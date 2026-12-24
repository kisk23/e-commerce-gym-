import { createHash } from "node:crypto"
import {
  ContainerRegistrationKeys,
  MedusaError,
  Modules,
} from "@medusajs/framework/utils"
import { BUNDLE_MODULE } from "../modules/bundle"
import { EMAIL_VERIFICATION_MODULE } from "../modules/email-verification"
import { WEEKLY_SUBSCRIPTION_MODULE } from "../modules/weekly-subscription"
import {
  DELIVERY_DAYS,
  type DeliveryDay,
} from "../modules/weekly-subscription/constants"
import {
  calculateWeeklyTotals,
  roundMoney,
} from "../modules/weekly-subscription/utils/pricing"
import { ensureSubscriberPhone } from "../utils/subscriber-phone"
import {
  bundleToRequestedItems,
  parseRequestedItems,
  snapshotItems,
} from "./items"
import type { DeliveryAddress, WeeklyQuote } from "./types"

export type CheckoutInput = {
  plan_id?: unknown
  bundle_id?: unknown
  items?: unknown
  delivery_day?: unknown
  address?: unknown
}

const invalid = (message: string): never => {
  throw new MedusaError(MedusaError.Types.INVALID_DATA, message)
}

const ADDRESS_FIELDS = [
  "first_name",
  "last_name",
  "address_1",
  "address_2",
  "city",
  "province",
  "postal_code",
  "country_code",
] as const

const parseAddress = (value: unknown): DeliveryAddress => {
  const source = (value || {}) as Record<string, unknown>
  const address = Object.fromEntries(
    ADDRESS_FIELDS.flatMap((field) => {
      const entry = source[field]
      const trimmed = typeof entry === "string" ? entry.trim() : ""

      return trimmed ? [[field, trimmed.slice(0, 200)]] : []
    })
  ) as Partial<DeliveryAddress>

  for (const field of [
    "first_name",
    "address_1",
    "city",
    "country_code",
  ] as const) {
    if (!address[field]) {
      invalid(`address.${field} is required`)
    }
  }

  return {
    ...address,
    country_code: address.country_code!.toLowerCase(),
  } as DeliveryAddress
}

const weeklyDeliveryFee = () => {
  const raw = process.env.WEEKLY_DELIVERY_FEE_AED?.trim()
  const fee = Number(raw)

  if (!raw || !Number.isFinite(fee) || fee < 0) {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      "Weekly delivery is not priced yet. Set WEEKLY_DELIVERY_FEE_AED."
    )
  }

  return fee
}

const findRegion = async (container: any, countryCode: string) => {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "region",
    fields: ["id", "currency_code", "countries.iso_2"],
  })
  const region = data.find((entry: any) =>
    entry.countries?.some((country: any) => country?.iso_2 === countryCode)
  )

  return region ?? invalid("We do not deliver to this country")
}

const buildQuote = async (
  container: any,
  input: CheckoutInput,
  phone: string
): Promise<{ quote: WeeklyQuote; regionId: string }> => {
  const weekly = container.resolve(WEEKLY_SUBSCRIPTION_MODULE)
  const deliveryDay = input.delivery_day as DeliveryDay

  if (!DELIVERY_DAYS.includes(deliveryDay)) {
    invalid(`delivery_day must be one of ${DELIVERY_DAYS.join(", ")}`)
  }

  if (typeof input.plan_id !== "string" || !input.plan_id) {
    invalid("plan_id is required")
  }

  const [plan] = await weekly.listWeeklyPlans({
    id: input.plan_id,
    is_active: true,
  })

  if (!plan) {
    invalid("Selected plan is not available")
  }

  const hasBundle = typeof input.bundle_id === "string" && !!input.bundle_id

  if (hasBundle === (input.items !== undefined)) {
    invalid("Send either bundle_id or items")
  }

  const address = parseAddress(input.address)
  const region = await findRegion(container, address.country_code)
  let bundleTitle = "Custom bundle"
  let bundleDiscount = 0
  let requested

  if (hasBundle) {
    const [bundle] = await container
      .resolve(BUNDLE_MODULE)
      .listBundles(
        { id: input.bundle_id, is_active: true },
        { relations: ["items"] }
      )

    if (!bundle?.items?.length) {
      invalid("Selected bundle is not available")
    }

    bundleTitle = bundle.title
    bundleDiscount = Math.min(
      100,
      Math.max(0, Number(bundle.discount_percentage) || 0)
    )
    requested = bundleToRequestedItems(bundle.items)
  } else {
    requested = parseRequestedItems(input.items)
  }

  if (!requested.length) {
    invalid("at least one item is required")
  }

  const items = await snapshotItems(container, requested, region.currency_code)
  const totals = calculateWeeklyTotals({
    weekly_bundle_amount: roundMoney(
      items.reduce((sum, item) => sum + item.unit_price * item.quantity, 0)
    ),
    weeks: plan.duration_weeks,
    bundle_discount_percentage: bundleDiscount,
    plan_discount_percentage: plan.discount_percentage,
    free_delivery: plan.free_delivery,
    weekly_delivery_fee: plan.free_delivery ? 0 : weeklyDeliveryFee(),
  })

  return {
    regionId: region.id,
    quote: {
      plan_id: plan.id,
      plan_title: plan.title,
      bundle_id: hasBundle ? (input.bundle_id as string) : null,
      bundle_title: bundleTitle,
      delivery_day: deliveryDay,
      delivery_address: { ...address, phone },
      currency_code: region.currency_code,
      items,
      totals,
    },
  }
}

/**
 * Prices a weekly subscription and puts it on its own cart, ready for payment.
 * The same request returns the same open cart.
 */
export const createWeeklyCheckout = async (
  container: any,
  {
    customerId,
    salesChannelId,
    input,
  }: {
    customerId: string
    salesChannelId?: string
    input: CheckoutInput
  }
) => {
  const verification = container.resolve(EMAIL_VERIFICATION_MODULE)

  if ((await verification.getStatusForCustomer(customerId)) !== "verified") {
    throw new MedusaError(
      MedusaError.Types.UNAUTHORIZED,
      "Verify your email before subscribing"
    )
  }

  const customers = container.resolve(Modules.CUSTOMER)
  const phone = await ensureSubscriberPhone(customers, customerId)
  const { quote, regionId } = await buildQuote(container, input, phone)
  const key = createHash("sha256")
    .update(JSON.stringify([customerId, quote]))
    .digest("hex")

  const weekly = container.resolve(WEEKLY_SUBSCRIPTION_MODULE)
  const carts = container.resolve(Modules.CART)

  const findOpen = async () => {
    const [open] = await weekly.listWeeklyCheckouts({
      idempotency_key: key,
      status: "open",
    })

    if (!open) {
      return null
    }

    const [cart] = await carts.listCarts({ id: open.cart_id })

    if (cart && !cart.completed_at) {
      return open
    }

    // Already paid (or the cart is gone): a repeat is a new purchase.
    await weekly.updateWeeklyCheckouts({ id: open.id, status: "expired" })
    return null
  }

  const respond = (checkout: { id: string; cart_id: string }) => ({
    checkout_id: checkout.id,
    cart_id: checkout.cart_id,
    currency_code: quote.currency_code,
    items: quote.items,
    ...quote.totals,
  })

  const existing = await findOpen()

  if (existing) {
    return respond(existing)
  }

  const customer = await customers.retrieveCustomer(customerId)
  const address = quote.delivery_address
  const cart = await carts.createCarts({
    region_id: regionId,
    currency_code: quote.currency_code,
    sales_channel_id: salesChannelId,
    customer_id: customerId,
    email: customer.email,
    shipping_address: address,
    billing_address: address,
    metadata: { weekly_subscription_purchase: true },
  })

  await carts.addLineItems({
    cart_id: cart.id,
    title: `Weekly subscription: ${quote.plan_title}`,
    subtitle: `${quote.bundle_title}, ${quote.totals.weeks} weeks`,
    quantity: 1,
    unit_price: quote.totals.final_total,
    is_custom_price: true,
    is_tax_inclusive: true,
    is_discountable: false,
    requires_shipping: false,
    metadata: { weekly_subscription_purchase: true },
  })

  try {
    return respond(
      await weekly.createWeeklyCheckouts({
        customer_id: customerId,
        cart_id: cart.id,
        idempotency_key: key,
        quote,
      })
    )
  } catch (error) {
    // A simultaneous identical request won the unique index.
    await carts.deleteCarts(cart.id)
    const winner = await findOpen()

    if (!winner) {
      throw error
    }

    return respond(winner)
  }
}

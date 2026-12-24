import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { WEEKLY_SUBSCRIPTION_MODULE } from "../modules/weekly-subscription"
import {
  deliveryDates,
  uaeToday,
} from "../modules/weekly-subscription/utils/schedule"
import type { WeeklyQuote } from "./types"

const DEFAULT_LEAD_DAYS = 2

const amount = (value: any): number =>
  Number(value?.numeric ?? value?.value ?? value ?? 0) || 0

const leadDays = () => {
  const raw = process.env.WEEKLY_DELIVERY_LEAD_DAYS?.trim()
  const days = Number(raw)

  return raw && Number.isSafeInteger(days) && days >= 0
    ? days
    : DEFAULT_LEAD_DAYS
}

const findCheckout = async (container: any, orderId: string) => {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "order_cart",
    fields: ["cart_id"],
    filters: { order_id: orderId },
  })
  const cartId = data?.[0]?.cart_id

  if (!cartId) {
    return null
  }

  const [checkout] = await container
    .resolve(WEEKLY_SUBSCRIPTION_MODULE)
    .listWeeklyCheckouts({ cart_id: cartId })

  return checkout ?? null
}

export const isWeeklyOrder = async (container: any, orderId: string) =>
  !!(await findCheckout(container, orderId))

/**
 * Creates the subscription and one delivery per week for a placed order.
 * Safe to run any number of times for the same order.
 */
export const activateWeeklySubscription = async (
  container: any,
  orderId: string
) => {
  const checkout = await findCheckout(container, orderId)

  if (!checkout) {
    return null
  }

  const weekly = container.resolve(WEEKLY_SUBSCRIPTION_MODULE)
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const quote = checkout.quote as WeeklyQuote
  const findSubscription = async () =>
    (await weekly.listWeeklySubscriptions({ checkout_id: checkout.id }))[0]

  let subscription = await findSubscription()

  if (!subscription) {
    const order = await container
      .resolve(Modules.ORDER)
      .retrieveOrder(orderId, {
        relations: ["items", "items.adjustments"],
      })
    // The cart can be edited through the store API, so check what was bought.
    const paid = (order.items || []).some((item: any) => {
      const discounts = (item.adjustments || []).reduce(
        (sum: number, adjustment: any) => sum + amount(adjustment.amount),
        0
      )

      return (
        !item.variant_id &&
        amount(item.unit_price) * amount(item.quantity) - discounts >=
          quote.totals.final_total - 0.005
      )
    })

    if (!paid || order.customer_id !== checkout.customer_id) {
      logger.error(
        `[weekly-subscriptions] Order ${orderId} does not match checkout ${checkout.id}; nothing was created`
      )
      return null
    }

    const [startDate] = deliveryDates(
      uaeToday(new Date(order.created_at)),
      quote.delivery_day,
      1,
      leadDays()
    )

    try {
      subscription = await weekly.createWeeklySubscriptions({
        customer_id: checkout.customer_id,
        plan_id: quote.plan_id,
        items: { items: quote.items },
        delivery_day: quote.delivery_day,
        number_of_weeks: quote.totals.weeks,
        status: "active",
        start_date: startDate,
        checkout_id: checkout.id,
        order_id: orderId,
        bundle_id: quote.bundle_id,
        bundle_title: quote.bundle_title,
        delivery_address: quote.delivery_address,
        currency_code: quote.currency_code,
        pricing: quote.totals,
      })
    } catch (error) {
      // Another delivery of the same event created it first.
      subscription = await findSubscription()

      if (!subscription) {
        throw error
      }
    }
  }

  const existing = await weekly.listWeeklyDeliveries(
    { subscription_id: subscription.id },
    { take: subscription.number_of_weeks }
  )
  const weeks = new Set(existing.map((delivery: any) => delivery.week_number))
  const missing = Array.from(
    { length: subscription.number_of_weeks },
    (_, index) => index + 1
  )
    .filter((week) => !weeks.has(week))
    .map((week) => ({
      subscription_id: subscription.id,
      week_number: week,
      scheduled_date: deliveryDates(
        subscription.start_date,
        subscription.delivery_day,
        week,
        0
      )[week - 1],
    }))

  if (missing.length) {
    try {
      await weekly.createWeeklyDeliveries(missing)
    } catch (error) {
      const count = (
        await weekly.listWeeklyDeliveries(
          { subscription_id: subscription.id },
          { take: subscription.number_of_weeks }
        )
      ).length

      if (count < subscription.number_of_weeks) {
        throw error
      }
    }
  }

  if (checkout.status !== "completed") {
    await weekly.updateWeeklyCheckouts({
      id: checkout.id,
      status: "completed",
    })
  }

  return subscription
}

import { writeFileSync } from "node:fs"
import type { ExecArgs } from "@medusajs/types"
import { Modules } from "@medusajs/framework/utils"
import {
  createApiKeysWorkflow,
  createCustomerAccountWorkflow,
  createProductsWorkflow,
  createRegionsWorkflow,
  createSalesChannelsWorkflow,
  createShippingOptionsWorkflow,
  createShippingProfilesWorkflow,
  createStockLocationsWorkflow,
  updateStoresWorkflow,
  linkSalesChannelsToApiKeyWorkflow,
  linkSalesChannelsToStockLocationWorkflow,
} from "@medusajs/medusa/core-flows"
import { BUNDLE_MODULE } from "../modules/bundle"
import { EMAIL_VERIFICATION_MODULE } from "../modules/email-verification"
import { WEEKLY_SUBSCRIPTION_MODULE } from "../modules/weekly-subscription"

/** Fixtures for the Playwright tests. Only for a throwaway database. */
export default async function seedE2E({ container }: ExecArgs) {
  const database = new URL(process.env.DATABASE_URL || "postgres://x/").pathname

  if (!database.includes("e2e")) {
    throw new Error("seed-e2e only runs on a database with 'e2e' in its name")
  }

  const resolve = (key: string): any => container.resolve(key)
  const link = resolve("link")
  const {
    result: [channel],
  } = await createSalesChannelsWorkflow(container).run({
    input: { salesChannelsData: [{ name: "E2E" }] },
  })
  const {
    result: [apiKey],
  } = await createApiKeysWorkflow(container).run({
    input: {
      api_keys: [{ title: "E2E", type: "publishable", created_by: "e2e" }],
    },
  })
  await linkSalesChannelsToApiKeyWorkflow(container).run({
    input: { id: apiKey.id, add: [channel.id] },
  })

  // /store/bundles reports the store's default currency.
  const [store] = await resolve(Modules.STORE).listStores()
  await updateStoresWorkflow(container).run({
    input: {
      selector: { id: store.id },
      update: {
        supported_currencies: [{ currency_code: "aed", is_default: true }],
      },
    },
  })

  await createRegionsWorkflow(container).run({
    input: {
      regions: [
        {
          name: "UAE",
          currency_code: "aed",
          countries: ["ae"],
          payment_providers: ["pp_system_default", "pp_stripe_stripe"],
        },
      ],
    },
  })

  const {
    result: [profile],
  } = await createShippingProfilesWorkflow(container).run({
    input: { data: [{ name: "Default", type: "default" }] },
  })
  const {
    result: [location],
  } = await createStockLocationsWorkflow(container).run({
    input: { locations: [{ name: "Dubai" }] },
  })
  const fulfillment = resolve(Modules.FULFILLMENT)
  const set = await fulfillment.createFulfillmentSets({
    name: "Delivery",
    type: "shipping",
    service_zones: [
      { name: "UAE", geo_zones: [{ type: "country", country_code: "ae" }] },
    ],
  })
  await link.create([
    {
      [Modules.STOCK_LOCATION]: { stock_location_id: location.id },
      [Modules.FULFILLMENT]: { fulfillment_set_id: set.id },
    },
    {
      [Modules.STOCK_LOCATION]: { stock_location_id: location.id },
      [Modules.FULFILLMENT]: { fulfillment_provider_id: "manual_manual" },
    },
  ])
  await linkSalesChannelsToStockLocationWorkflow(container).run({
    input: { id: location.id, add: [channel.id] },
  })
  await createShippingOptionsWorkflow(container).run({
    input: [
      {
        name: "Standard",
        service_zone_id: set.service_zones[0].id,
        shipping_profile_id: profile.id,
        provider_id: "manual_manual",
        price_type: "flat",
        type: { label: "Standard", description: "Standard", code: "standard" },
        prices: [{ currency_code: "aed", amount: 10 }],
      },
    ],
  })

  const { result: products } = await createProductsWorkflow(container).run({
    input: {
      products: ["Spinach", "Tomato", "Mango"].map((title, index) => ({
        title,
        handle: title.toLowerCase(),
        status: "published" as const,
        shipping_profile_id: profile.id,
        sales_channels: [{ id: channel.id }],
        metadata: {
          nutrition_per_100g: { calories: 20, protein: 1, carbs: 4, fat: 0 },
        },
        options: [{ title: "Size", values: ["100g"] }],
        variants: [
          {
            title: "100g",
            options: { Size: "100g" },
            manage_inventory: false,
            prices: [{ currency_code: "aed", amount: 4 + index }],
          },
        ],
      })),
    },
  })

  const bundles = resolve(BUNDLE_MODULE)
  const bundle = await bundles.createBundles({
    title: "Greens Box",
    bundle_type: "special",
    discount_percentage: 10,
    total_price: 45,
  })
  await bundles.createBundleItems(
    products.slice(0, 2).map((product) => ({
      bundle_id: bundle.id,
      product_id: product.id,
      product_title: product.title,
      variant_id: product.variants[0].id,
      variant_title: "100g",
      quantity: 1,
      weight: 500,
    }))
  )

  await resolve(WEEKLY_SUBSCRIPTION_MODULE).createWeeklyPlans({
    title: "Four weeks",
    price_amount: 0,
    duration_weeks: 4,
    discount_percentage: 5,
    free_delivery: false,
    benefits_text: "Fresh every week",
  })

  const auth = resolve(Modules.AUTH)
  const verification = resolve(EMAIL_VERIFICATION_MODULE)

  for (const [email, phone] of [
    ["buyer@e2e.test", "+971501234567"],
    ["nophone@e2e.test", undefined],
  ]) {
    const { authIdentity } = await auth.register("emailpass", {
      body: { email, password: "test-password-123" },
    })
    const { result: customer } = await createCustomerAccountWorkflow(
      container
    ).run({
      input: {
        authIdentityId: authIdentity.id,
        customerData: {
          email: email as string,
          first_name: "Test",
          last_name: "Buyer",
          phone,
        },
      },
    })

    for (const record of await verification.listEmailVerifications({
      customer_id: customer.id,
    })) {
      await verification.updateEmailVerifications({
        id: record.id,
        status: "verified",
      })
    }
  }

  writeFileSync(
    process.env.E2E_KEY_FILE || "e2e-publishable-key.txt",
    apiKey.token
  )
}

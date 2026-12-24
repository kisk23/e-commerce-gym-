import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { Modules } from "@medusajs/framework/utils"
import { BUNDLE_MODULE } from "../../src/modules/bundle"
import { SUBSCRIPTION_MODULE } from "../../src/modules/subscription"
import { WEEKLY_SUBSCRIPTION_MODULE } from "../../src/modules/weekly-subscription"
import { activateWeeklySubscription } from "../../src/weekly-subscriptions/activate"
import activateMonthly from "../../src/subscribers/order-placed-subscription"
import { createCustomer, createPublishableHeaders } from "./helpers"

jest.setTimeout(240 * 1000)
process.env.WEEKLY_DELIVERY_FEE_AED = "15"
delete process.env.SUBSCRIPTIONS_LEGACY_ENABLED

const ADDRESS = {
  first_name: "Test",
  address_1: "1 Marina Walk",
  city: "Dubai",
  country_code: "ae",
}

medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    describe("weekly subscriptions", () => {
      let publishable: Record<string, string>
      let regionId: string
      let salesChannelId: string
      let variantId: string
      let productId: string
      let planId: string
      let bundleId: string
      let admin: { authorization: string }

      const resolve = (key: string): any => getContainer().resolve(key)
      const weekly = () => resolve(WEEKLY_SUBSCRIPTION_MODULE)
      const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms))

      const failure = async (request: Promise<any>) =>
        (await request.then(
          () => {
            throw new Error("expected the request to fail")
          },
          (e: any) => e
        )).response

      const newCustomer = (phone?: string, email = "buyer@example.com") =>
        createCustomer(api, getContainer(), publishable, { email, phone })

      const subscribe = (headers: any, body: object = {}) =>
        api.post(
          "/store/subscriptions",
          {
            plan_id: planId,
            items: [{ variant_id: variantId, quantity: 3 }],
            delivery_day: "monday",
            address: ADDRESS,
            ...body,
          },
          { headers }
        )

      const pay = async (cartId: string, headers: any) => {
        const collection = await api.post(
          "/store/payment-collections",
          { cart_id: cartId },
          { headers }
        )
        await api.post(
          `/store/payment-collections/${collection.data.payment_collection.id}/payment-sessions`,
          { provider_id: "pp_system_default" },
          { headers }
        )
        const completed = await api.post(
          `/store/carts/${cartId}/complete`,
          {},
          { headers }
        )

        expect(completed.data.type).toBe("order")
        return completed.data.order.id as string
      }

      const waitForSubscriptions = async (count: number) => {
        for (let attempt = 0; attempt < 60; attempt++) {
          const list = await weekly().listWeeklySubscriptions(
            {},
            { relations: ["deliveries"] }
          )

          if (
            list.length === count &&
            list.every(
              (s: any) => s.deliveries.length === s.number_of_weeks
            )
          ) {
            return list
          }

          await sleep(200)
        }

        throw new Error(`expected ${count} subscriptions`)
      }

      beforeEach(async () => {
        const channel = await createPublishableHeaders(getContainer())
        publishable = channel.headers
        salesChannelId = channel.salesChannel.id

        const region = await resolve(Modules.REGION).createRegions({
          name: "UAE",
          currency_code: "aed",
          countries: ["ae"],
        })
        regionId = region.id
        await resolve("link").create({
          [Modules.REGION]: { region_id: regionId },
          [Modules.PAYMENT]: { payment_provider_id: "pp_system_default" },
        })

        const product = await resolve(Modules.PRODUCT).createProducts({
          title: "Spinach",
          status: "published",
          metadata: {
            nutrition_per_100g: {
              calories: 23,
              protein: 3,
              carbs: 4,
              fat: 0,
            },
          },
          options: [{ title: "Size", values: ["100g"] }],
          variants: [
            {
              title: "100g",
              options: { Size: "100g" },
              manage_inventory: false,
            },
          ],
        })
        productId = product.id
        variantId = product.variants[0].id
        const priceSet = await resolve(Modules.PRICING).createPriceSets({
          prices: [{ amount: 10, currency_code: "aed" }],
        })
        await resolve("link").create({
          [Modules.PRODUCT]: { variant_id: variantId },
          [Modules.PRICING]: { price_set_id: priceSet.id },
        })
        await resolve("link").create({
          [Modules.PRODUCT]: { product_id: productId },
          [Modules.SALES_CHANNEL]: { sales_channel_id: salesChannelId },
        })

        planId = (
          await weekly().createWeeklyPlans({
            title: "Four weeks",
            price_amount: 0,
            duration_weeks: 4,
            discount_percentage: 5,
            free_delivery: false,
          })
        ).id

        const bundles = resolve(BUNDLE_MODULE)
        bundleId = (
          await bundles.createBundles({
            title: "Greens",
            discount_percentage: 10,
          })
        ).id
        await bundles.createBundleItems({
          bundle_id: bundleId,
          product_id: productId,
          product_title: "Spinach",
          variant_id: variantId,
          variant_title: "100g",
          quantity: 1,
          weight: 500,
        })

        const user = await api.post("/auth/user/emailpass/register", {
          email: "admin@example.com",
          password: "test-password-123",
        })
        const users = resolve(Modules.USER)
        const created = await users.createUsers({ email: "admin@example.com" })
        const auth = resolve(Modules.AUTH)
        const { auth_identity_id } = JSON.parse(
          Buffer.from(user.data.token.split(".")[1], "base64url").toString()
        )
        await auth.updateAuthIdentities({
          id: auth_identity_id,
          app_metadata: { user_id: created.id },
        })
        const login = await api.post("/auth/user/emailpass", {
          email: "admin@example.com",
          password: "test-password-123",
        })
        admin = { authorization: `Bearer ${login.data.token}` }
      })

      it("requires a valid phone number", async () => {
        const customer = await newCustomer()
        const response = await failure(subscribe(customer.headers))

        expect(response.status).toBe(400)
        expect(response.data.message).toContain("phone")
        expect(await weekly().listWeeklyCheckouts({})).toHaveLength(0)
      })

      it("requires a verified email and a signed-in customer", async () => {
        expect((await failure(subscribe(publishable))).status).toBe(401)

        const customer = await newCustomer("0501234567")
        const verification = resolve("emailVerification")
        const [record] = await verification.listEmailVerifications({
          customer_id: customer.id,
        })
        await verification.updateEmailVerifications({
          id: record.id,
          status: "not_yet",
        })

        expect((await failure(subscribe(customer.headers))).status).toBe(401)
      })

      it("prices a curated bundle and a custom list", async () => {
        const customer = await newCustomer("050 123 4567")
        const curated = await subscribe(customer.headers, {
          bundle_id: bundleId,
          items: undefined,
        })

        // 5 units x 10 AED x 4 weeks = 200; 10% + 5% = 30; delivery 60.
        expect(curated.data).toMatchObject({
          original_amount: 200,
          discount_amount: 30,
          delivery_amount: 60,
          final_total: 230,
        })

        // One 100g unit is accepted: the 500g minimum is a storefront rule.
        const custom = await subscribe(customer.headers, {
          items: [{ variant_id: variantId, quantity: 1 }],
        })

        expect(custom.data).toMatchObject({
          original_amount: 40,
          discount_amount: 2,
          final_total: 98,
        })

        const { data } = await api.get(
          `/store/carts/${curated.data.cart_id}`,
          { headers: customer.headers }
        )

        expect(data.cart.total).toBe(230)

        for (const quantity of [0, 1.5, "2"]) {
          const response = await failure(
            subscribe(customer.headers, {
              items: [{ variant_id: variantId, quantity }],
            })
          )

          expect(response.status).toBe(400)
        }
      })

      it("returns the same cart for a repeated request", async () => {
        const customer = await newCustomer("0501234567")
        const first = await subscribe(customer.headers)
        const [second, third] = await Promise.all([
          subscribe(customer.headers),
          subscribe(customer.headers),
        ])

        expect(second.data.cart_id).toBe(first.data.cart_id)
        expect(third.data.cart_id).toBe(first.data.cart_id)
        expect(await weekly().listWeeklyCheckouts({})).toHaveLength(1)
      })

      it("creates nothing until payment, then one delivery per week", async () => {
        const customer = await newCustomer("0501234567")
        const { data } = await subscribe(customer.headers, {
          bundle_id: bundleId,
          items: undefined,
        })

        // No payment session: completing the cart fails.
        await failure(
          api.post(
            `/store/carts/${data.cart_id}/complete`,
            {},
            { headers: customer.headers }
          )
        )
        await sleep(500)
        expect(await weekly().listWeeklySubscriptions({})).toHaveLength(0)
        expect(await weekly().listWeeklyDeliveries({})).toHaveLength(0)

        const orderId = await pay(data.cart_id, customer.headers)
        const [subscription] = await waitForSubscriptions(1)

        expect(subscription.status).toBe("active")
        expect(subscription.number_of_weeks).toBe(4)
        expect(subscription.deliveries).toHaveLength(4)

        // Repeated order.placed events change nothing.
        await activateWeeklySubscription(getContainer(), orderId)
        await Promise.all([
          activateWeeklySubscription(getContainer(), orderId),
          activateWeeklySubscription(getContainer(), orderId),
        ])
        expect(await weekly().listWeeklySubscriptions({})).toHaveLength(1)
        expect(await weekly().listWeeklyDeliveries({})).toHaveLength(4)

        // Editing the bundle later does not change the subscription.
        const bundles = resolve(BUNDLE_MODULE)
        const [item] = await bundles.listBundleItems({ bundle_id: bundleId })
        await bundles.updateBundleItems({ id: item.id, weight: 2000 })
        const list = await api.get("/store/subscriptions", {
          headers: customer.headers,
        })

        expect(list.data.subscriptions[0].items.items[0].quantity).toBe(5)
      })

      it("does not activate a stale monthly plan from a weekly order", async () => {
        const customer = await newCustomer("0501234567")
        const monthly = resolve(SUBSCRIPTION_MODULE)
        await monthly.ensureDefaultPlans()
        const [plan] = await monthly.listSubscriptionPlans({})
        await resolve(Modules.CUSTOMER).updateCustomers(customer.id, {
          metadata: { subscription_pending_plan_id: plan.id },
        })

        const { data } = await subscribe(customer.headers)
        const orderId = await pay(data.cart_id, customer.headers)
        await waitForSubscriptions(1)
        await activateMonthly({
          event: { data: { id: orderId } },
          container: getContainer(),
        } as any)

        expect(await monthly.listCustomerSubscriptions({})).toHaveLength(0)
      })

      it("creates nothing when the paid cart was altered", async () => {
        const customer = await newCustomer("0501234567")
        const { data } = await subscribe(customer.headers)
        const carts = resolve(Modules.CART)
        const [line] = await carts.listLineItems({ cart_id: data.cart_id })
        await carts.updateLineItems(line.id, { unit_price: 1 })

        const orderId = await pay(data.cart_id, customer.headers)

        expect(
          await activateWeeklySubscription(getContainer(), orderId)
        ).toBeNull()
        expect(await weekly().listWeeklySubscriptions({})).toHaveLength(0)
      })

      it("stops new monthly purchases but keeps the plans", async () => {
        const customer = await newCustomer("0501234567")
        const plans = await api.get("/store/subscriptions/plans", {
          headers: publishable,
        })
        const cart = await api.post(
          "/store/carts",
          { region_id: regionId },
          { headers: customer.headers }
        )
        const response = await failure(
          api.post(
            `/store/carts/${cart.data.cart.id}/subscription-plan`,
            { plan_id: plans.data.plans[0].id },
            { headers: customer.headers }
          )
        )

        expect(response.status).toBe(400)
        expect(response.data.message).toContain("no longer sold")
      })

      it("keeps the one-time order flow working", async () => {
        const customer = await newCustomer("0501234567")
        const cart = await api.post(
          "/store/carts",
          {
            region_id: regionId,
            sales_channel_id: salesChannelId,
            shipping_address: ADDRESS,
          },
          { headers: customer.headers }
        )
        const cartId = cart.data.cart.id
        const added = await api.post(
          `/store/carts/${cartId}/line-item-bundles`,
          { items: [{ variant_id: variantId, quantity: 5 }] },
          { headers: customer.headers }
        )

        expect(added.data.cart.items[0].quantity).toBe(5)

        const stock = await resolve(Modules.FULFILLMENT).createShippingProfiles({
          name: "Default",
          type: "default",
        })
        await resolve("link").create({
          [Modules.PRODUCT]: { product_id: productId },
          [Modules.FULFILLMENT]: { shipping_profile_id: stock.id },
        })
        const location = await resolve(
          Modules.STOCK_LOCATION
        ).createStockLocations({ name: "Dubai" })
        const fulfillment = resolve(Modules.FULFILLMENT)
        const set = await fulfillment.createFulfillmentSets({
          name: "Delivery",
          type: "shipping",
          service_zones: [
            {
              name: "UAE",
              geo_zones: [{ type: "country", country_code: "ae" }],
            },
          ],
        })
        await resolve("link").create([
          {
            [Modules.STOCK_LOCATION]: { stock_location_id: location.id },
            [Modules.FULFILLMENT]: { fulfillment_set_id: set.id },
          },
          {
            [Modules.STOCK_LOCATION]: { stock_location_id: location.id },
            [Modules.FULFILLMENT]: {
              fulfillment_provider_id: "manual_manual",
            },
          },
          {
            [Modules.SALES_CHANNEL]: { sales_channel_id: salesChannelId },
            [Modules.STOCK_LOCATION]: { stock_location_id: location.id },
          },
        ])
        const option = await api.post(
          "/admin/shipping-options",
          {
            name: "Standard",
            service_zone_id: set.service_zones[0].id,
            shipping_profile_id: stock.id,
            provider_id: "manual_manual",
            price_type: "flat",
            type: { label: "Standard", description: "Standard", code: "std" },
            prices: [{ currency_code: "aed", amount: 0 }],
          },
          { headers: admin }
        )
        await api.post(
          `/store/carts/${cartId}/shipping-methods`,
          { option_id: option.data.shipping_option.id },
          { headers: customer.headers }
        )
        const orderId = await pay(cartId, customer.headers)

        await sleep(1000)
        expect(
          await activateWeeklySubscription(getContainer(), orderId)
        ).toBeNull()
        expect(await weekly().listWeeklySubscriptions({})).toHaveLength(0)
      })

      it("lets an admin manage plans and deliveries", async () => {
        expect((await failure(api.get("/admin/weekly-plans"))).status).toBe(
          401
        )

        const plan = await api.post(
          "/admin/weekly-plans",
          { title: "Two weeks", price_amount: 0, duration_weeks: 2 },
          { headers: admin }
        )
        await api.delete(`/admin/weekly-plans/${plan.data.plan.id}`, {
          headers: admin,
        })
        const active = await api.get("/store/weekly-plans", {
          headers: publishable,
        })

        expect(active.data.plans.map((p: any) => p.id)).toEqual([planId])

        const customer = await newCustomer("0501234567")
        await api.post(
          "/store/customers/me/date-of-birth",
          { date_of_birth: "1990-05-17", consent: true },
          { headers: customer.headers }
        )
        const { data } = await subscribe(customer.headers)
        await pay(data.cart_id, customer.headers)
        const [subscription] = await waitForSubscriptions(1)

        const subscribers = await api.get("/admin/weekly-subscriptions", {
          headers: admin,
        })

        expect(subscribers.data.subscribers[0]).toMatchObject({
          weeks_left: 4,
          customer: { phone: "+971501234567" },
        })
        expect(JSON.stringify(subscribers.data)).not.toContain("1990-05-17")

        const first = subscription.deliveries.find(
          (d: any) => d.week_number === 1
        )
        const week = await api.get(
          `/admin/weekly-deliveries?from=${first.scheduled_date}`,
          { headers: admin }
        )

        expect(week.data.deliveries).toHaveLength(1)

        const updated = await api.post(
          `/admin/weekly-deliveries/${first.id}`,
          {
            status: "preparing",
            add_ons: [{ variant_id: variantId, quantity: 2 }],
          },
          { headers: admin }
        )

        expect(updated.data.delivery.status).toBe("preparing")
        expect(updated.data.delivery.add_ons.items[0].quantity).toBe(2)
        // Resend points at a closed port in tests, so the failure surfaces.
        expect(updated.data.email_sent).toBe(false)

        for (const delivery of subscription.deliveries) {
          await api.post(
            `/admin/weekly-deliveries/${delivery.id}`,
            { is_skipped: true },
            { headers: admin }
          )
        }

        expect(
          (await weekly().retrieveWeeklySubscription(subscription.id)).status
        ).toBe("completed")
      })

      it("lets an admin cancel a subscription and its remaining open deliveries", async () => {
        const customer = await newCustomer("0501234567")
        const { data } = await subscribe(customer.headers)
        await pay(data.cart_id, customer.headers)
        const [subscription] = await waitForSubscriptions(1)

        expect(
          (
            await failure(
              api.post(`/admin/weekly-subscriptions/${subscription.id}`, {
                status: "cancelled",
              })
            )
          ).status
        ).toBe(401)

        expect(
          (
            await failure(
              api.post(
                `/admin/weekly-subscriptions/${subscription.id}`,
                { status: "active" },
                { headers: admin }
              )
            )
          ).status
        ).toBe(400)

        const first = subscription.deliveries.find(
          (d: any) => d.week_number === 1
        )
        await api.post(
          `/admin/weekly-deliveries/${first.id}`,
          { status: "delivered" },
          { headers: admin }
        )

        const cancelled = await api.post(
          `/admin/weekly-subscriptions/${subscription.id}`,
          { status: "cancelled" },
          { headers: admin }
        )

        expect(cancelled.data.subscription.status).toBe("cancelled")
        expect(cancelled.data.cancelled_deliveries).toBe(3)

        const deliveries = await weekly().listWeeklyDeliveries(
          { subscription_id: subscription.id },
          { order: { week_number: "ASC" } }
        )
        expect(deliveries.map((d: any) => d.status)).toEqual([
          "delivered",
          "cancelled",
          "cancelled",
          "cancelled",
        ])

        const subscribers = await api.get("/admin/weekly-subscriptions", {
          headers: admin,
        })
        expect(subscribers.data.subscribers[0]).toMatchObject({
          id: subscription.id,
          status: "cancelled",
          weeks_left: 0,
        })
      })
    })
  },
})

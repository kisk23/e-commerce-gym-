import { expect, test, type Page } from "@playwright/test"
import { e2eEnv } from "./utils/env"

/**
 * Needs the fixtures from medusa-server/src/scripts/seed-e2e.ts, so it only
 * runs when E2E_SEEDED=true.
 */
test.skip(process.env.E2E_SEEDED !== "true", "needs the seeded e2e database")
test.describe.configure({ mode: "serial" })

const base = `/${e2eEnv.countryCode}`

const signIn = async (page: Page, email: string) => {
  await page.goto(`${base}/account`)
  await page.getByTestId("email-input").fill(email)
  await page.getByTestId("password-input").fill("test-password-123")
  await page.getByTestId("sign-in-button").click()
  // The existing login action always redirects with this parameter.
  await page.waitForURL(/step=address/, { timeout: 30_000 })
}

const addCustomItem = async (page: Page) => {
  await page.goto(`${base}/products/mango`)
  await page.getByTestId("add-bundle-button").first().click()
}

test("the product page does not go below 500g", async ({ page }) => {
  await page.goto(`${base}/products/spinach`)
  const input = page.locator('input[type="number"]').first()

  await expect(input).toHaveValue("500")
  await expect(
    page.getByRole("button", { name: "Decrease quantity" }).first()
  ).toBeDisabled()
  await input.fill("100")
  await expect(input).toHaveValue("500")
})

test("the builder stores at least 500g per item", async ({ page }) => {
  await page.goto(`${base}/bundles/create`)
  await page.evaluate(() =>
    window.localStorage.setItem(
      "custom_bundle_items_v1",
      JSON.stringify([
        {
          key: "prod_x:variant_x",
          variantId: "variant_x",
          quantity: 100,
          product: { id: "prod_x", title: "Tampered", variants: [] },
        },
      ])
    )
  )
  await page.reload()
  await expect(page.getByText("500g ·").first()).toBeVisible()
})

test("signup keeps the date disabled until consent", async ({ page }) => {
  await page.goto(`${base}/account`)
  await page.getByTestId("register-button").click()

  const consent = page.getByTestId("dob-consent")
  const date = page.getByTestId("dob-input")

  await expect(consent).not.toBeChecked()
  await expect(date).toBeDisabled()
  await consent.check()
  await date.fill("1990-05-17")
  await consent.uncheck()
  await expect(date).toBeDisabled()
  await expect(date).toHaveValue("")
})

test("profile saves a date of birth and deletes it on withdrawal", async ({
  page,
}) => {
  await signIn(page, "buyer@e2e.test")
  await page.goto(`${base}/account/profile`)

  const consent = page.getByTestId("dob-consent")
  const date = page.getByTestId("dob-input")

  await expect(date).toBeDisabled()
  await consent.check()
  await date.fill("1990-05-17")
  await page.getByTestId("dob-save").click()
  await expect(page.getByText("Date of birth saved.")).toBeVisible()
  await page.reload()
  await expect(date).toHaveValue("1990-05-17")

  await page.getByTestId("dob-withdraw").click()
  await expect(page.getByText(/was deleted/)).toBeVisible()
  await page.reload()
  await expect(consent).not.toBeChecked()
  await expect(date).toHaveValue("")
})

test("a customer without a phone must add one first", async ({ page }) => {
  await signIn(page, "nophone@e2e.test")
  await page.goto(`${base}/subscribe`)
  await page.getByLabel("Address", { exact: true }).fill("1 Marina Walk")
  await page.getByLabel("City").fill("Dubai")

  await expect(page.getByTestId("weekly-phone-required")).toBeVisible()
  await expect(page.getByTestId("weekly-review")).toBeDisabled()

  await page.getByTestId("weekly-phone").fill("123")
  await page.getByTestId("weekly-phone-save").click()
  await expect(page.getByText(/valid phone number/)).toBeVisible()
  await expect(page.getByTestId("weekly-review")).toBeDisabled()

  await page.getByTestId("weekly-phone").fill("050 765 4321")
  await page.getByTestId("weekly-phone-save").click()
  await expect(page.getByTestId("weekly-phone-required")).toBeHidden()
  await expect(page.getByTestId("weekly-review")).toBeEnabled()
})

test("subscribes to a curated bundle and keeps the shopping cart", async ({
  page,
  context,
}) => {
  test.setTimeout(120_000)
  await signIn(page, "buyer@e2e.test")

  // Something in the shopping cart that must survive the subscription.
  await page.goto(`${base}/bundles`)
  await page.getByTestId("add-bundle-to-cart").first().click()
  const cartCookie = async () =>
    (await context.cookies()).find((c) => c.name === "_medusa_cart_id")?.value
  await expect.poll(cartCookie).toBeTruthy()
  const shoppingCart = await cartCookie()

  await page.getByTestId("subscribe-bundle").first().click()
  await page.getByLabel("Address", { exact: true }).fill("1 Marina Walk")
  await page.getByLabel("City").fill("Dubai")
  await page.getByTestId("weekly-review").click()

  // 2 x 500g at 4 and 5 AED = 45 a week; 4 weeks = 180; 10% + 5% = 27.
  const breakdown = page.getByTestId("weekly-breakdown")
  await expect(breakdown).toContainText("180")
  await expect(breakdown).toContainText("18")
  await expect(page.getByTestId("weekly-final")).toContainText("213")

  await page.getByTestId("weekly-pay").click()
  await page.getByRole("radio", { name: /manual/i }).click()
  await page.getByTestId("submit-payment-button").click()
  await expect(page.getByTestId("weekly-order-complete")).toBeVisible({
    timeout: 60_000,
  })
  expect(await cartCookie()).toBe(shoppingCart)

  await expect(async () => {
    await page.goto(`${base}/account/subscriptions`)
    await expect(page.getByTestId("weekly-delivery")).toHaveCount(4, {
      timeout: 2_000,
    })
  }).toPass({ timeout: 30_000 })
  const supportNotice = page.getByTestId("weekly-cancel-support").first()
  await expect(supportNotice).toBeVisible()
  await expect(supportNotice.locator('a[href^="mailto:info@elvardubai.com"]')).toBeVisible()
})

test("subscribes to a custom bundle up to the price breakdown", async ({
  page,
}) => {
  await signIn(page, "buyer@e2e.test")
  await addCustomItem(page)
  await page.goto(`${base}/subscribe?bundle=custom`)
  await expect(page.getByTestId("weekly-custom-items")).toContainText("500g")
  await page.getByLabel("Address", { exact: true }).fill("2 Marina Walk")
  await page.getByLabel("City").fill("Dubai")
  await page.getByTestId("weekly-review").click()

  // 500g of Mango at 6 AED = 30 a week; 120 - 6 + 60 delivery = 174.
  await expect(page.getByTestId("weekly-final")).toContainText("174")
})

test("the old monthly plans are hidden", async ({ page }) => {
  await page.goto(`${base}/subscriptions`)
  await expect(page.getByTestId("weekly-start")).toBeVisible()
  await expect(page.getByText(/Subscribe Now/i)).toHaveCount(0)
})

test("one-time checkout still completes", async ({ page }) => {
  test.setTimeout(150_000)
  await signIn(page, "buyer@e2e.test")
  await page.goto(`${base}/bundles`)
  await page.getByTestId("add-bundle-to-cart").first().click()
  await expect(page.getByRole("status").first()).toContainText(/Added|cart/i)
  await page.goto(`${base}/checkout?step=address`)

  await page.getByTestId("shipping-first-name-input").fill("Test")
  await page.getByTestId("shipping-last-name-input").fill("Buyer")
  await page.getByTestId("shipping-address-input").fill("1 Marina Walk")
  await page.getByTestId("shipping-city-input").fill("Dubai")
  const country = page.getByTestId("shipping-country-select")
  await country.selectOption("ae")
  await page.getByTestId("shipping-email-input").fill("buyer@e2e.test")
  await page.getByTestId("shipping-phone-input").fill("+971501234567")
  const postal = page.getByTestId("shipping-postal-code-input")
  if (await postal.count()) {
    await postal.fill("00000")
  }
  await page.getByTestId("submit-address-button").click()

  await page.getByRole("radio", { name: /standard/i }).click()
  await page.getByRole("button", { name: "Continue to payment" }).click()
  await page.getByRole("radio", { name: /manual/i }).click()
  await page.getByTestId("submit-payment-button").click()
  await page.getByRole("button", { name: "Place order" }).click()

  await expect(page).toHaveURL(/\/order\/.+\/confirmed/, { timeout: 60_000 })
  await expect(page.getByTestId("weekly-order-complete")).toHaveCount(0)
})

test("pays for a weekly subscription with a Stripe test card", async ({
  page,
}) => {
  test.setTimeout(150_000)
  await signIn(page, "buyer@e2e.test")
  await page.goto(`${base}/subscribe`)
  await page.getByTestId("weekly-day").selectOption("thursday")
  await page.getByLabel("Address", { exact: true }).fill("3 Marina Walk")
  await page.getByLabel("City").fill("Dubai")
  await page.getByTestId("weekly-review").click()
  await page.getByTestId("weekly-pay").click()
  await page.getByRole("radio", { name: /card/i }).first().click()

  const stripe = page.frameLocator(
    'iframe[title="Secure payment input frame"] >> nth=0'
  )
  await stripe.locator('input[name="number"]').fill("4242424242424242")
  await stripe.locator('input[name="expiry"]').fill("12/34")
  await stripe.locator('input[name="cvc"]').fill("123")
  const postal = stripe.locator('input[name="postalCode"]')
  if (await postal.count()) {
    await postal.fill("12345")
  }
  const pay = page.getByRole("button", { name: "Pay and place order" })
  // Stripe grows its form after the card is typed, which moves the button.
  let last = -1
  await expect
    .poll(
      async () => {
        const y = (await pay.boundingBox())?.y ?? -1
        const settled = y === last
        last = y
        return settled
      },
      { intervals: [1500] }
    )
    .toBe(true)
  await pay.click()
  await expect(page.getByTestId("weekly-order-complete")).toBeVisible({
    timeout: 60_000,
  })
})

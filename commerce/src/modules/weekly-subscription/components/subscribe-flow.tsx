"use client"

import {
  createWeeklyCheckout,
  saveCustomerPhone,
} from "@lib/data/weekly-subscriptions"
import { StoreBundle } from "@lib/types/bundle"
import {
  DELIVERY_DAYS,
  WeeklyPlan,
  WeeklyQuote,
} from "@lib/types/weekly-subscription"
import { convertToLocale } from "@lib/util/money"
import { normalizePhoneToE164 } from "@lib/util/phone"
import { Button } from "@medusajs/ui"
import {
  BundleProvider,
  useBundleContext,
} from "@modules/bundle/store/bundle-context"
import { toWeightUnits, WEIGHT_STEP_G } from "@modules/bundle/utils/weight"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { useState } from "react"

type Props = {
  plans: WeeklyPlan[]
  bundles: StoreBundle[]
  initialBundleId: string
  initialPhone: string
  initialAddress: Record<string, string>
  countryCode: string
}

const CUSTOM = "custom"
const FIELD = "h-11 rounded-md border border-ui-border-base px-4 w-full"

const ADDRESS_FIELDS = [
  { name: "first_name", label: "First name", required: true },
  { name: "last_name", label: "Last name", required: false },
  { name: "address_1", label: "Address", required: true },
  { name: "address_2", label: "Apartment, building", required: false },
  { name: "city", label: "City", required: true },
]

const capitalize = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1)

function Flow({
  plans,
  bundles,
  initialBundleId,
  initialPhone,
  initialAddress,
  countryCode,
}: Props) {
  const { items } = useBundleContext()
  const [planId, setPlanId] = useState(plans[0]?.id ?? "")
  const [bundleId, setBundleId] = useState(initialBundleId)
  const [deliveryDay, setDeliveryDay] = useState<string>(DELIVERY_DAYS[0])
  const [address, setAddress] = useState(initialAddress)
  const [phone, setPhone] = useState(normalizePhoneToE164(initialPhone) ?? "")
  const [phoneInput, setPhoneInput] = useState(initialPhone)
  const [quote, setQuote] = useState<WeeklyQuote | null>(null)
  const [message, setMessage] = useState("")
  const [busy, setBusy] = useState(false)

  const isCustom = bundleId === CUSTOM
  const hasSelection = isCustom ? items.length > 0 : !!bundleId
  const complete =
    !!planId &&
    hasSelection &&
    ADDRESS_FIELDS.every(
      (field) => !field.required || address[field.name]?.trim()
    )

  // A shown price is only valid for the choices it was calculated from.
  const change = (apply: () => void) => {
    apply()
    setQuote(null)
    setMessage("")
  }

  const savePhone = async () => {
    setBusy(true)
    const result = await saveCustomerPhone(phoneInput)
    setBusy(false)

    if (!result.ok) {
      setMessage(result.error)
      return
    }

    setPhone(result.data)
    setMessage("")
  }

  const review = async (event: React.FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setMessage("")
    const result = await createWeeklyCheckout({
      plan_id: planId,
      ...(isCustom
        ? {
            items: items.map((item) => ({
              variant_id: item.variantId,
              quantity: toWeightUnits(item.quantity),
            })),
          }
        : { bundle_id: bundleId }),
      delivery_day: deliveryDay,
      address: { ...address, country_code: countryCode },
    })
    setBusy(false)

    if (result.ok) {
      setQuote(result.data)
    } else {
      setMessage(result.error)
    }
  }

  if (!plans.length) {
    return <p>No weekly plans are available yet.</p>
  }

  const money = (amount: number) =>
    convertToLocale({ amount, currency_code: quote?.currency_code || "aed" })

  return (
    <div className="flex flex-col gap-8">
      <form className="flex flex-col gap-6" onSubmit={review}>
        <label className="flex flex-col gap-1">
          <span className="font-semibold">Plan</span>
          <select
            className={FIELD}
            value={planId}
            onChange={(e) => change(() => setPlanId(e.target.value))}
            data-testid="weekly-plan"
          >
            {plans.map((plan) => (
              <option key={plan.id} value={plan.id}>
                {plan.title}: {plan.duration_weeks} weeks
                {plan.discount_percentage
                  ? `, ${plan.discount_percentage}% off`
                  : ""}
                {plan.free_delivery ? ", free delivery" : ""}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="font-semibold">Bundle</span>
          <select
            className={FIELD}
            value={bundleId}
            onChange={(e) => change(() => setBundleId(e.target.value))}
            data-testid="weekly-bundle"
          >
            {bundles.map((bundle) => (
              <option key={bundle.id} value={bundle.id}>
                {bundle.title}
              </option>
            ))}
            <option value={CUSTOM}>My custom bundle</option>
          </select>
        </label>

        {isCustom && (
          <div className="text-small-regular" data-testid="weekly-custom-items">
            {items.length ? (
              <ul>
                {items.map((item) => (
                  <li key={item.key}>
                    {item.product.title}:{" "}
                    {toWeightUnits(item.quantity) * WEIGHT_STEP_G}g
                  </li>
                ))}
              </ul>
            ) : (
              <p>Your custom bundle is empty.</p>
            )}
            <LocalizedClientLink href="/bundles/create" className="underline">
              Edit custom bundle
            </LocalizedClientLink>
          </div>
        )}

        <label className="flex flex-col gap-1">
          <span className="font-semibold">Delivery day</span>
          <select
            className={FIELD}
            value={deliveryDay}
            onChange={(e) => change(() => setDeliveryDay(e.target.value))}
            data-testid="weekly-day"
          >
            {DELIVERY_DAYS.map((day) => (
              <option key={day} value={day}>
                {capitalize(day)}
              </option>
            ))}
          </select>
        </label>

        <fieldset className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <legend className="font-semibold mb-2">Delivery address</legend>
          {ADDRESS_FIELDS.map((field) => (
            <label key={field.name} className="flex flex-col gap-1">
              <span className="text-small-regular">{field.label}</span>
              <input
                className={FIELD}
                name={field.name}
                required={field.required}
                value={address[field.name] ?? ""}
                onChange={(e) =>
                  change(() =>
                    setAddress({ ...address, [field.name]: e.target.value })
                  )
                }
              />
            </label>
          ))}
        </fieldset>

        {!phone && (
          <div
            className="flex flex-col gap-2 rounded-md border border-accent p-4"
            data-testid="weekly-phone-required"
          >
            <label className="flex flex-col gap-1">
              <span className="font-semibold">
                Add your phone number to subscribe
              </span>
              <input
                type="tel"
                className={FIELD}
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                data-testid="weekly-phone"
              />
            </label>
            <Button
              type="button"
              variant="secondary"
              onClick={savePhone}
              isLoading={busy}
              data-testid="weekly-phone-save"
            >
              Save phone number
            </Button>
          </div>
        )}

        <Button
          type="submit"
          disabled={!phone || !complete || busy}
          isLoading={busy && !!phone}
          data-testid="weekly-review"
        >
          Show total
        </Button>
      </form>

      {message && (
        <p role="alert" className="text-accent">
          {message}
        </p>
      )}

      {quote && (
        <div
          className="rounded-md border p-4 flex flex-col gap-2"
          data-testid="weekly-breakdown"
        >
          <h2 className="font-semibold">Total for {quote.weeks} weeks</h2>
          {[
            ["Original amount", money(quote.original_amount)],
            ["Bundle discount", `-${money(quote.bundle_discount_amount)}`],
            ["Plan discount", `-${money(quote.plan_discount_amount)}`],
            ["Delivery", money(quote.delivery_amount)],
          ].map(([label, value]) => (
            <div key={label} className="flex justify-between">
              <span>{label}</span>
              <span>{value}</span>
            </div>
          ))}
          <div className="flex justify-between font-bold border-t pt-2">
            <span>Final total</span>
            <span data-testid="weekly-final">{money(quote.final_total)}</span>
          </div>
          <LocalizedClientLink
            href={`/subscribe/payment?cart=${quote.cart_id}&step=payment`}
            className="text-center rounded-md bg-primary text-white py-3 mt-2"
            data-testid="weekly-pay"
          >
            Continue to payment
          </LocalizedClientLink>
        </div>
      )}
    </div>
  )
}

export default function SubscribeFlow(props: Props) {
  return (
    <BundleProvider>
      <Flow {...props} />
    </BundleProvider>
  )
}

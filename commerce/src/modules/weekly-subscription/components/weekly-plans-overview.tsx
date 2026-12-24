import { WeeklyPlan } from "@lib/types/weekly-subscription"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

export default function WeeklyPlansOverview({
  plans,
}: {
  plans: WeeklyPlan[]
}) {
  return (
    <div className="content-container py-10">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-primary mb-4">
          Weekly subscriptions
        </h1>
        <p className="text-gray-500 mb-8">
          Pick a bundle and get it delivered every week.
        </p>
        {!plans.length && <p>No weekly plans are available yet.</p>}
        <ul className="grid grid-cols-1 small:grid-cols-3 gap-4">
          {plans.map((plan) => (
            <li key={plan.id} className="rounded-2xl border p-5">
              <h2 className="font-semibold">{plan.title}</h2>
              <p>{plan.duration_weeks} weeks</p>
              {!!plan.discount_percentage && (
                <p>{plan.discount_percentage}% off</p>
              )}
              {plan.free_delivery && <p>Free delivery</p>}
              {plan.benefits_text && (
                <p className="text-small-regular text-gray-500 mt-2 whitespace-pre-line">
                  {plan.benefits_text}
                </p>
              )}
            </li>
          ))}
        </ul>
        <div className="flex gap-3 mt-8">
          <LocalizedClientLink
            href="/subscribe"
            className="rounded-md bg-primary text-white px-5 py-3"
            data-testid="weekly-start"
          >
            Subscribe
          </LocalizedClientLink>
          <LocalizedClientLink
            href="/bundles/create"
            className="rounded-md border px-5 py-3"
          >
            Build a custom bundle first
          </LocalizedClientLink>
        </div>
      </div>
    </div>
  )
}

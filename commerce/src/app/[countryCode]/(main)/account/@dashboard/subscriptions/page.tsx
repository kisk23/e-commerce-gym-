import { listMyWeeklySubscriptions } from "@lib/data/weekly-subscriptions"
import { DELIVERY_STATUS_LABELS } from "@lib/types/weekly-subscription"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { Metadata } from "next"

export const metadata: Metadata = {
  title: "Subscriptions",
  description: "Your weekly subscriptions and deliveries.",
}

const DONE = ["delivered", "missed", "cancelled"]

export default async function AccountSubscriptions() {
  const subscriptions = await listMyWeeklySubscriptions()

  return (
    <div className="w-full" data-testid="weekly-subscriptions-page">
      <h1 className="text-2xl-semi mb-6">Subscriptions</h1>
      {!subscriptions.length && (
        <p>
          You have no weekly subscriptions.{" "}
          <LocalizedClientLink href="/subscribe" className="underline">
            Start one
          </LocalizedClientLink>
        </p>
      )}
      <div className="flex flex-col gap-6">
        {subscriptions.map((subscription) => {
          const upcoming = subscription.deliveries.filter(
            (delivery) =>
              !delivery.is_skipped && !DONE.includes(delivery.status)
          )

          return (
            <section
              key={subscription.id}
              className="rounded-2xl border p-5"
              data-testid="weekly-subscription"
            >
              <h2 className="font-semibold">
                {subscription.plan?.title}: {subscription.bundle_title}
              </h2>
              <p className="text-small-regular text-gray-500">
                {subscription.status}, every {subscription.delivery_day},{" "}
                {upcoming.length} of {subscription.number_of_weeks} weeks left
              </p>
              <ul className="mt-3 divide-y">
                {upcoming.map((delivery) => (
                  <li
                    key={delivery.id}
                    className="flex justify-between py-2"
                    data-testid="weekly-delivery"
                  >
                    <span>
                      Week {delivery.week_number}: {delivery.scheduled_date}
                    </span>
                    <span>{DELIVERY_STATUS_LABELS[delivery.status]}</span>
                  </li>
                ))}
              </ul>
              {subscription.status !== "cancelled" && (
                <p
                  className="mt-4 pt-3 border-t text-small-regular text-gray-500"
                  data-testid="weekly-cancel-support"
                >
                  To cancel this subscription or request a refund, please email{" "}
                  <a
                    href={`mailto:info@elvardubai.com?subject=${encodeURIComponent(
                      `Weekly Subscription Cancellation / Refund (${subscription.id})`
                    )}`}
                    className="underline text-primary"
                  >
                    info@elvardubai.com
                  </a>
                  .
                </p>
              )}
            </section>
          )
        })}
      </div>
    </div>
  )
}

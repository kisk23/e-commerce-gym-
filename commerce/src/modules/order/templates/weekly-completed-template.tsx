import LocalizedClientLink from "@modules/common/components/localized-client-link"

export default function WeeklyCompletedTemplate({
  displayId,
}: {
  displayId?: number
}) {
  return (
    <div
      className="content-container py-16 flex flex-col items-center gap-4 text-center"
      data-testid="weekly-order-complete"
    >
      <h1 className="text-3xl font-bold text-primary">
        Your weekly subscription is confirmed
      </h1>
      <p>Order #{displayId}. Your deliveries are listed in your account.</p>
      <LocalizedClientLink href="/account/subscriptions" className="underline">
        View deliveries
      </LocalizedClientLink>
    </div>
  )
}

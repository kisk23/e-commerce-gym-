const MESSAGES: Record<string, string> = {
  preparing: "We are preparing your delivery.",
  out_for_delivery: "Your delivery is on its way.",
  delivered: "Your delivery has arrived. Enjoy!",
  missed: "We could not complete your delivery. We will be in touch.",
}

type DeliveryStatusEmailProps = {
  first_name?: string | null
  status: string
  week_number: number
  scheduled_date: string
  bundle_title: string
}

export const DeliveryStatusEmail = ({
  first_name,
  status,
  week_number,
  scheduled_date,
  bundle_title,
}: DeliveryStatusEmailProps) => (
  <div style={{ fontFamily: "Arial, sans-serif", color: "#213C02" }}>
    <h2>Hello {first_name || "there"},</h2>
    <p>{MESSAGES[status] ?? "Your delivery was updated."}</p>
    <p>
      {bundle_title}, week {week_number}, scheduled for {scheduled_date}.
    </p>
    <p>Elvar</p>
  </div>
)

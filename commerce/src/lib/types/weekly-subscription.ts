export type WeeklyPlan = {
  id: string
  title: string
  price_amount: number
  duration_weeks: number
  discount_percentage: number
  free_delivery: boolean
  benefits_text: string | null
}

export type WeeklyDelivery = {
  id: string
  week_number: number
  scheduled_date: string
  status: string
  is_skipped: boolean
}

export type WeeklySubscription = {
  id: string
  status: string
  bundle_title: string
  delivery_day: string
  number_of_weeks: number
  start_date: string
  plan?: { title: string } | null
  deliveries: WeeklyDelivery[]
}

export type WeeklyQuote = {
  cart_id: string
  currency_code: string
  weeks: number
  original_amount: number
  bundle_discount_amount: number
  plan_discount_amount: number
  discount_amount: number
  delivery_amount: number
  final_total: number
}

export const DELIVERY_DAYS = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
] as const

export const DELIVERY_STATUS_LABELS: Record<string, string> = {
  scheduled: "Scheduled",
  preparing: "Preparing",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  missed: "Missed",
  cancelled: "Cancelled",
}

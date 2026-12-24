export const DELIVERY_DAYS = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
] as const

export const SUBSCRIPTION_STATUSES = [
  "pending",
  "active",
  "paused",
  "completed",
  "cancelled",
] as const

// Skipping is tracked by the separate `is_skipped` flag, not by status.
export const DELIVERY_STATUSES = [
  "scheduled",
  "preparing",
  "out_for_delivery",
  "delivered",
  "missed",
  "cancelled",
] as const

// A delivery in one of these states needs no further work.
export const FINAL_DELIVERY_STATUSES: readonly string[] = [
  "delivered",
  "missed",
  "cancelled",
]

export const CHECKOUT_STATUSES = ["open", "completed", "expired"] as const

export type DeliveryDay = (typeof DELIVERY_DAYS)[number]
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number]
export type DeliveryStatus = (typeof DELIVERY_STATUSES)[number]

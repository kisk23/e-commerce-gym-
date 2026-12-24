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
  "delivered",
  "cancelled",
] as const

export type DeliveryDay = (typeof DELIVERY_DAYS)[number]
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number]
export type DeliveryStatus = (typeof DELIVERY_STATUSES)[number]

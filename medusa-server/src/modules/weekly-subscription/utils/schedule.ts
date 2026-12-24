import { DELIVERY_DAYS, type DeliveryDay } from "../constants"

const DAY_MS = 24 * 60 * 60 * 1000

/** Today's calendar date in the UAE (UTC+4, no daylight saving). */
export const uaeToday = (now: Date = new Date()) =>
  new Date(now.getTime() + 4 * 60 * 60 * 1000).toISOString().slice(0, 10)

export const addDays = (date: string, days: number) =>
  new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS)
    .toISOString()
    .slice(0, 10)

/** 0 for Monday, 6 for Sunday. */
const weekdayIndex = (date: string) =>
  (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7

export const startOfWeek = (date: string) => addDays(date, -weekdayIndex(date))

/**
 * One date per week, starting with the first `deliveryDay` that is at least
 * `leadDays` after `orderDate`.
 */
export const deliveryDates = (
  orderDate: string,
  deliveryDay: DeliveryDay,
  weeks: number,
  leadDays: number
): string[] => {
  const earliest = addDays(orderDate, leadDays)
  const wait =
    (DELIVERY_DAYS.indexOf(deliveryDay) - weekdayIndex(earliest) + 7) % 7
  const first = addDays(earliest, wait)

  return Array.from({ length: weeks }, (_, week) => addDays(first, week * 7))
}

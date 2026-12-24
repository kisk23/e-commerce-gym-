import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { Modules } from "@medusajs/framework/utils"
import { WEEKLY_SUBSCRIPTION_MODULE } from "../../../modules/weekly-subscription"
import {
  addDays,
  startOfWeek,
  uaeToday,
} from "../../../modules/weekly-subscription/utils/schedule"
import { isCalendarDate } from "../../../utils/calendar-date"

/** Deliveries between ?from and ?to; by default, Monday to Sunday this week. */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const weekly: any = req.scope.resolve(WEEKLY_SUBSCRIPTION_MODULE)
  const from = isCalendarDate(req.query.from)
    ? req.query.from
    : startOfWeek(uaeToday())
  const to = isCalendarDate(req.query.to) ? req.query.to : addDays(from, 6)
  const deliveries = await weekly.listWeeklyDeliveries(
    { scheduled_date: { $gte: from, $lte: to } },
    {
      relations: ["subscription"],
      order: { scheduled_date: "ASC" },
      take: 500,
    }
  )
  const people = await (
    req.scope.resolve(Modules.CUSTOMER) as any
  ).listCustomers(
    {
      id: deliveries.map((entry: any) => entry.subscription.customer_id),
    },
    { select: ["id", "first_name", "last_name", "phone"], take: 500 }
  )
  const byId = new Map(people.map((person: any) => [person.id, person]))

  res.status(200).json({
    from,
    to,
    deliveries: deliveries.map((entry: any) => ({
      id: entry.id,
      week_number: entry.week_number,
      number_of_weeks: entry.subscription.number_of_weeks,
      scheduled_date: entry.scheduled_date,
      status: entry.status,
      is_skipped: entry.is_skipped,
      add_ons: entry.add_ons?.items ?? [],
      items: entry.subscription.items?.items ?? [],
      bundle_title: entry.subscription.bundle_title,
      address: entry.subscription.delivery_address,
      customer: byId.get(entry.subscription.customer_id) ?? null,
    })),
  })
}

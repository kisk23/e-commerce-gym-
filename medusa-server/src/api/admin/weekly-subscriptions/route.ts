import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { Modules } from "@medusajs/framework/utils"
import { WEEKLY_SUBSCRIPTION_MODULE } from "../../../modules/weekly-subscription"
import { isDeliveryOpen } from "../../../weekly-subscriptions/deliveries"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const weekly: any = req.scope.resolve(WEEKLY_SUBSCRIPTION_MODULE)
  const customers: any = req.scope.resolve(Modules.CUSTOMER)
  const offset = Math.max(0, Number(req.query.offset) || 0)
  const [subscriptions, count] = await weekly.listAndCountWeeklySubscriptions(
    {},
    {
      relations: ["plan", "deliveries"],
      order: { created_at: "DESC" },
      skip: offset,
      take: 100,
    }
  )
  // Only contact fields: metadata (date of birth) is never selected.
  const people = await customers.listCustomers(
    { id: subscriptions.map((entry: any) => entry.customer_id) },
    {
      select: ["id", "email", "first_name", "last_name", "phone"],
      take: 100,
    }
  )
  const byId = new Map(people.map((person: any) => [person.id, person]))

  res.status(200).json({
    count,
    offset,
    subscribers: subscriptions.map((entry: any) => {
      const person: any = byId.get(entry.customer_id)

      return {
        id: entry.id,
        status: entry.status,
        plan_title: entry.plan?.title,
        bundle_title: entry.bundle_title,
        delivery_day: entry.delivery_day,
        start_date: entry.start_date,
        number_of_weeks: entry.number_of_weeks,
        weeks_left: entry.deliveries.filter(isDeliveryOpen).length,
        customer: person
          ? {
              email: person.email,
              first_name: person.first_name,
              last_name: person.last_name,
              phone: person.phone,
            }
          : null,
      }
    }),
  })
}

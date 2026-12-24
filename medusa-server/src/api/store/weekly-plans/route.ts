import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { WEEKLY_SUBSCRIPTION_MODULE } from "../../../modules/weekly-subscription"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const weekly: any = req.scope.resolve(WEEKLY_SUBSCRIPTION_MODULE)
  const plans = await weekly.listWeeklyPlans(
    { is_active: true },
    { order: { rank: "ASC", duration_weeks: "ASC" } }
  )

  res.status(200).json({ plans })
}

import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { WEEKLY_SUBSCRIPTION_MODULE } from "../../../modules/weekly-subscription"
import { parsePlanInput } from "../../../modules/weekly-subscription/utils/plan-input"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const weekly: any = req.scope.resolve(WEEKLY_SUBSCRIPTION_MODULE)
  const plans = await weekly.listWeeklyPlans(
    {},
    { order: { rank: "ASC", duration_weeks: "ASC" }, take: 200 }
  )

  res.status(200).json({ plans })
}

export async function POST(
  req: MedusaRequest<Record<string, unknown>>,
  res: MedusaResponse
) {
  const weekly: any = req.scope.resolve(WEEKLY_SUBSCRIPTION_MODULE)
  const data = parsePlanInput(req.body || {})

  if (
    !data.title ||
    data.price_amount === undefined ||
    data.duration_weeks === undefined
  ) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "title, price_amount and duration_weeks are required"
    )
  }

  res.status(200).json({ plan: await weekly.createWeeklyPlans(data) })
}

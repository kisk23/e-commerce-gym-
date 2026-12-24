import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { WEEKLY_SUBSCRIPTION_MODULE } from "../../../../modules/weekly-subscription"
import { parsePlanInput } from "../../../../modules/weekly-subscription/utils/plan-input"

const update = async (
  req: MedusaRequest,
  res: MedusaResponse,
  data: Record<string, unknown>
) => {
  const weekly: any = req.scope.resolve(WEEKLY_SUBSCRIPTION_MODULE)

  // Throws NOT_FOUND for an unknown id.
  await weekly.retrieveWeeklyPlan(req.params.id)

  res.status(200).json({
    plan: await weekly.updateWeeklyPlans({ ...data, id: req.params.id }),
  })
}

export async function POST(
  req: MedusaRequest<Record<string, unknown>>,
  res: MedusaResponse
) {
  await update(req, res, parsePlanInput(req.body || {}))
}

/** Deactivates the plan; existing subscriptions keep referring to it. */
export async function DELETE(req: MedusaRequest, res: MedusaResponse) {
  await update(req, res, { is_active: false })
}

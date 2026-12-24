import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { cancelWeeklySubscription } from "../../../../weekly-subscriptions/deliveries"

export async function POST(
  req: MedusaRequest<{ status?: unknown }>,
  res: MedusaResponse
) {
  if (req.body?.status !== "cancelled") {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      'status must be "cancelled"'
    )
  }

  res
    .status(200)
    .json(await cancelWeeklySubscription(req.scope, req.params.id))
}

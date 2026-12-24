import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { updateDelivery } from "../../../../weekly-subscriptions/deliveries"

export async function POST(
  req: MedusaRequest<Record<string, unknown>>,
  res: MedusaResponse
) {
  res
    .status(200)
    .json(await updateDelivery(req.scope, req.params.id, req.body || {}))
}

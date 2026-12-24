import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
  MedusaStoreRequest,
} from "@medusajs/framework/http"
import { WEEKLY_SUBSCRIPTION_MODULE } from "../../../modules/weekly-subscription"
import {
  createWeeklyCheckout,
  type CheckoutInput,
} from "../../../weekly-subscriptions/checkout"

export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) {
  const weekly: any = req.scope.resolve(WEEKLY_SUBSCRIPTION_MODULE)
  const subscriptions = await weekly.listWeeklySubscriptions(
    { customer_id: req.auth_context.actor_id },
    { relations: ["plan", "deliveries"], order: { created_at: "DESC" } }
  )

  res.status(200).json({
    subscriptions: subscriptions.map((subscription: any) => ({
      ...subscription,
      deliveries: [...subscription.deliveries].sort(
        (a: any, b: any) => a.week_number - b.week_number
      ),
    })),
  })
}

export async function POST(
  req: AuthenticatedMedusaRequest<CheckoutInput>,
  res: MedusaResponse
) {
  const { publishable_key_context } = req as unknown as MedusaStoreRequest

  res.status(200).json(
    await createWeeklyCheckout(req.scope, {
      customerId: req.auth_context.actor_id,
      salesChannelId: publishable_key_context?.sales_channel_ids?.[0],
      input: req.body || {},
    })
  )
}

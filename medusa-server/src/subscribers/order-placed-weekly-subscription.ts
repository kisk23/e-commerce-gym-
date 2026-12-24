import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { activateWeeklySubscription } from "../weekly-subscriptions/activate"

export default async function createWeeklySubscriptionOnOrder({
  event,
  container,
}: SubscriberArgs<{ id: string }>) {
  if (event?.data?.id) {
    await activateWeeklySubscription(container, event.data.id)
  }
}

export const config: SubscriberConfig = {
  event: "order.placed",
}

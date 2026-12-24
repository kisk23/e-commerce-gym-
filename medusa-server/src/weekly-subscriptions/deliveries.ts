import {
  ContainerRegistrationKeys,
  MedusaError,
  Modules,
} from "@medusajs/framework/utils"
import { WEEKLY_SUBSCRIPTION_MODULE } from "../modules/weekly-subscription"
import {
  DELIVERY_STATUSES,
  FINAL_DELIVERY_STATUSES,
} from "../modules/weekly-subscription/constants"
import { parseRequestedItems, snapshotItems } from "./items"

const EMAIL_STATUSES = ["preparing", "out_for_delivery", "delivered", "missed"]

const invalid = (message: string): never => {
  throw new MedusaError(MedusaError.Types.INVALID_DATA, message)
}

export const isDeliveryOpen = (delivery: {
  status: string
  is_skipped: boolean
}) => !delivery.is_skipped && !FINAL_DELIVERY_STATUSES.includes(delivery.status)

/** Returns false when the email could not be sent; the status still stands. */
const sendStatusEmail = async (
  container: any,
  delivery: any,
  subscription: any
) => {
  try {
    const customer = await container
      .resolve(Modules.CUSTOMER)
      .retrieveCustomer(subscription.customer_id)
    const to =
      process.env.ORDER_EMAIL_TEST_RECIPIENT?.trim() || customer.email

    await container.resolve(Modules.NOTIFICATION).createNotifications({
      to,
      channel: "email",
      template: "delivery-status",
      data: {
        first_name: customer.first_name,
        status: delivery.status,
        week_number: delivery.week_number,
        scheduled_date: delivery.scheduled_date,
        bundle_title: subscription.bundle_title,
      },
      trigger_type: "weekly_delivery.status_changed",
      resource_id: delivery.id,
      resource_type: "weekly_delivery",
      receiver_id: customer.id,
    })

    return true
  } catch (error) {
    container
      .resolve(ContainerRegistrationKeys.LOGGER)
      .error(
        `[weekly-subscriptions] Status email failed for delivery ${delivery.id}: ${
          (error as Error).message
        }`
      )

    return false
  }
}

export const updateDelivery = async (
  container: any,
  id: string,
  input: { status?: unknown; is_skipped?: unknown; add_ons?: unknown }
) => {
  const weekly = container.resolve(WEEKLY_SUBSCRIPTION_MODULE)
  const current = await weekly.retrieveWeeklyDelivery(id)
  const subscription = await weekly.retrieveWeeklySubscription(
    current.subscription_id
  )
  const data: Record<string, unknown> = { id }

  if (input.status !== undefined) {
    if (!DELIVERY_STATUSES.includes(input.status as never)) {
      invalid(`status must be one of ${DELIVERY_STATUSES.join(", ")}`)
    }

    data.status = input.status
  }

  if (input.is_skipped !== undefined) {
    if (typeof input.is_skipped !== "boolean") {
      invalid("is_skipped must be true or false")
    }

    data.is_skipped = input.is_skipped
  }

  if (input.add_ons !== undefined) {
    // Recorded for packing only; nothing is charged.
    const items = await snapshotItems(
      container,
      parseRequestedItems(input.add_ons),
      subscription.currency_code
    )
    data.add_ons = items.length ? { items } : null
  }

  const delivery = await weekly.updateWeeklyDeliveries(data)
  const all = await weekly.listWeeklyDeliveries(
    { subscription_id: subscription.id },
    { take: subscription.number_of_weeks }
  )
  const status = all.some(isDeliveryOpen) ? "active" : "completed"

  if (
    ["active", "completed"].includes(subscription.status) &&
    status !== subscription.status
  ) {
    await weekly.updateWeeklySubscriptions({ id: subscription.id, status })
  }

  const notify =
    delivery.status !== current.status &&
    EMAIL_STATUSES.includes(delivery.status)

  return {
    delivery,
    email_sent: notify
      ? await sendStatusEmail(container, delivery, subscription)
      : null,
  }
}

/**
 * Cancels a weekly subscription and any remaining open deliveries.
 * Past delivered, missed, or skipped weeks keep their existing state.
 */
export const cancelWeeklySubscription = async (
  container: any,
  id: string
) => {
  const weekly = container.resolve(WEEKLY_SUBSCRIPTION_MODULE)
  const current = await weekly.retrieveWeeklySubscription(id)
  const deliveries = await weekly.listWeeklyDeliveries(
    { subscription_id: current.id },
    { take: Math.max(100, Number(current.number_of_weeks) || 100) }
  )
  const openDeliveries = deliveries.filter(isDeliveryOpen)

  for (const delivery of openDeliveries) {
    await weekly.updateWeeklyDeliveries({
      id: delivery.id,
      status: "cancelled",
    })
  }

  const subscription =
    current.status === "cancelled"
      ? current
      : await weekly.updateWeeklySubscriptions({
          id: current.id,
          status: "cancelled",
        })

  return {
    subscription,
    cancelled_deliveries: openDeliveries.length,
  }
}

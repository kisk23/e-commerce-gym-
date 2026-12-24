import { model } from "@medusajs/framework/utils"
import { DELIVERY_DAYS, SUBSCRIPTION_STATUSES } from "../constants"
import { WeeklyDelivery } from "./weekly-delivery"
import { WeeklyPlan } from "./weekly-plan"

export const WeeklySubscription = model
  .define("weekly_subscription", {
    id: model.id({ prefix: "wsub" }).primaryKey(),
    customer_id: model.text().index(),
    plan: model.belongsTo(() => WeeklyPlan, { mappedBy: "subscriptions" }),
    // Snapshot of the bundle items and prices: { items: BundleItemSnapshot[] }
    items: model.json(),
    delivery_day: model.enum([...DELIVERY_DAYS]),
    number_of_weeks: model.number(),
    status: model.enum([...SUBSCRIPTION_STATUSES]).default("pending"),
    // Calendar date, YYYY-MM-DD
    start_date: model.text(),
    checkout_id: model.text(),
    order_id: model.text(),
    bundle_id: model.text().nullable(),
    bundle_title: model.text(),
    delivery_address: model.json(),
    currency_code: model.text(),
    // Price breakdown agreed at checkout.
    pricing: model.json(),
    deliveries: model.hasMany(() => WeeklyDelivery, {
      mappedBy: "subscription",
    }),
  })
  // One subscription per checkout, however often order.placed is delivered.
  .indexes([
    {
      name: "IDX_weekly_subscription_checkout_unique",
      on: ["checkout_id"],
      unique: true,
      where: "deleted_at IS NULL",
    },
  ])
  .checks([
    {
      name: "weekly_subscription_number_of_weeks_check",
      expression: (columns) => `${columns.number_of_weeks} >= 1`,
    },
  ])

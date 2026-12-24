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
    deliveries: model.hasMany(() => WeeklyDelivery, {
      mappedBy: "subscription",
    }),
  })
  .checks([
    {
      name: "weekly_subscription_number_of_weeks_check",
      expression: (columns) => `${columns.number_of_weeks} >= 1`,
    },
  ])

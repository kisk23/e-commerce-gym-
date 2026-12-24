import { Module } from "@medusajs/framework/utils"
import WeeklySubscriptionModuleService from "./service"

export const WEEKLY_SUBSCRIPTION_MODULE = "weeklySubscription"

export default Module(WEEKLY_SUBSCRIPTION_MODULE, {
  service: WeeklySubscriptionModuleService,
})

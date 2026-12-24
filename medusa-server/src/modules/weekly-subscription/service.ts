import { MedusaService } from "@medusajs/framework/utils"
import { WeeklyDelivery } from "./models/weekly-delivery"
import { WeeklyPlan } from "./models/weekly-plan"
import { WeeklySubscription } from "./models/weekly-subscription"

class WeeklySubscriptionModuleService extends MedusaService({
  WeeklyPlan,
  WeeklySubscription,
  WeeklyDelivery,
}) {}

export default WeeklySubscriptionModuleService

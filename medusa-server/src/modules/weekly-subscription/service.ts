import { MedusaService } from "@medusajs/framework/utils"
import { WeeklyCheckout } from "./models/weekly-checkout"
import { WeeklyDelivery } from "./models/weekly-delivery"
import { WeeklyPlan } from "./models/weekly-plan"
import { WeeklySubscription } from "./models/weekly-subscription"

class WeeklySubscriptionModuleService extends MedusaService({
  WeeklyPlan,
  WeeklySubscription,
  WeeklyDelivery,
  WeeklyCheckout,
}) {}

export default WeeklySubscriptionModuleService

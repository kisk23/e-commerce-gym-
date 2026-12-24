import type { DeliveryDay } from "../modules/weekly-subscription/constants"
import type { BundleItemSnapshot } from "../modules/weekly-subscription/utils/items"
import type { WeeklyTotals } from "../modules/weekly-subscription/utils/pricing"

export type DeliveryAddress = {
  first_name: string
  last_name?: string
  address_1: string
  address_2?: string
  city: string
  province?: string
  postal_code?: string
  country_code: string
}

export type WeeklyQuote = {
  plan_id: string
  plan_title: string
  bundle_id: string | null
  bundle_title: string
  delivery_day: DeliveryDay
  delivery_address: DeliveryAddress & { phone: string }
  currency_code: string
  items: BundleItemSnapshot[]
  totals: WeeklyTotals
}

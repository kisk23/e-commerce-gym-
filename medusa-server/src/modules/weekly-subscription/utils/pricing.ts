export type WeeklyTotals = {
  weeks: number
  weekly_bundle_amount: number
  original_amount: number
  bundle_discount_amount: number
  plan_discount_amount: number
  discount_amount: number
  delivery_amount: number
  final_total: number
}

export const roundMoney = (value: number) => Math.round(value * 100) / 100

/**
 * weeks x bundle price, minus the bundle and plan discounts (both taken from
 * the original amount and rounded to whole AED), plus delivery for each week.
 */
export const calculateWeeklyTotals = (input: {
  weekly_bundle_amount: number
  weeks: number
  bundle_discount_percentage: number
  plan_discount_percentage: number
  free_delivery: boolean
  weekly_delivery_fee: number
}): WeeklyTotals => {
  const original = roundMoney(input.weekly_bundle_amount * input.weeks)
  const discountOf = (percentage: number) =>
    Math.round((original * percentage) / 100)

  const bundleDiscount = discountOf(input.bundle_discount_percentage)
  const planDiscount = discountOf(input.plan_discount_percentage)
  const discount = Math.min(original, bundleDiscount + planDiscount)
  const delivery = input.free_delivery
    ? 0
    : roundMoney(input.weekly_delivery_fee * input.weeks)

  return {
    weeks: input.weeks,
    weekly_bundle_amount: roundMoney(input.weekly_bundle_amount),
    original_amount: original,
    bundle_discount_amount: bundleDiscount,
    plan_discount_amount: planDiscount,
    discount_amount: discount,
    delivery_amount: delivery,
    final_total: roundMoney(original - discount + delivery),
  }
}

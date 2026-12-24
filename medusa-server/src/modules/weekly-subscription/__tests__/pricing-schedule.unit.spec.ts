import { calculateWeeklyTotals } from "../utils/pricing"
import { deliveryDates, startOfWeek, uaeToday } from "../utils/schedule"

const base = {
  weekly_bundle_amount: 47.5,
  weeks: 4,
  bundle_discount_percentage: 10,
  plan_discount_percentage: 5,
  free_delivery: false,
  weekly_delivery_fee: 15,
}

describe("calculateWeeklyTotals", () => {
  it("adds the two discounts and charges delivery every week", () => {
    expect(calculateWeeklyTotals(base)).toEqual({
      weeks: 4,
      weekly_bundle_amount: 47.5,
      original_amount: 190,
      bundle_discount_amount: 19,
      plan_discount_amount: 10, // 9.5 rounds up
      discount_amount: 29,
      delivery_amount: 60,
      final_total: 221,
    })
  })

  it("rounds each discount to whole AED on its own", () => {
    const totals = calculateWeeklyTotals({
      ...base,
      weekly_bundle_amount: 2.6,
      weeks: 1,
      bundle_discount_percentage: 17,
      plan_discount_percentage: 17,
      free_delivery: true,
    })

    // 0.442 rounds to 0 twice; together it would have rounded to 1.
    expect(totals.discount_amount).toBe(0)
    expect(totals.final_total).toBe(2.6)
  })

  it("skips delivery for free-delivery plans and never goes negative", () => {
    expect(
      calculateWeeklyTotals({
        ...base,
        bundle_discount_percentage: 100,
        plan_discount_percentage: 99,
        free_delivery: true,
      }).final_total
    ).toBe(0)
  })
})

describe("delivery schedule", () => {
  it("creates one date per week on the chosen day, after the lead time", () => {
    // 2026-12-24 is a Thursday.
    expect(deliveryDates("2026-12-24", "monday", 3, 2)).toEqual([
      "2026-12-28",
      "2027-01-04",
      "2027-01-11",
    ])
    expect(deliveryDates("2026-12-24", "saturday", 1, 2)).toEqual([
      "2026-12-26",
    ])
    expect(deliveryDates("2026-12-24", "friday", 1, 2)).toEqual(["2027-01-01"])
  })

  it.each([1, 4, 12, 52])("creates %i deliveries for %i weeks", (weeks) => {
    expect(deliveryDates("2026-12-24", "sunday", weeks, 2)).toHaveLength(weeks)
  })

  it("uses the UAE calendar date", () => {
    expect(uaeToday(new Date("2026-12-24T21:00:00Z"))).toBe("2026-12-25")
    expect(startOfWeek("2026-12-27")).toBe("2026-12-21")
  })
})

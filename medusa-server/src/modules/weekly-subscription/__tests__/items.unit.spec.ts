import {
  assertValidItems,
  assertValidUnits,
  calculateNutrition,
} from "../utils/items"

describe("weekly subscription items", () => {
  const item = {
    product_id: "prod_1",
    variant_id: "variant_1",
    title: "Spinach",
    quantity: 1,
    unit_price: 2.5,
  }

  it("accepts a single 100g unit", () => {
    expect(assertValidItems([item])).toEqual([item])
  })

  it.each([0, -1, 1.5, "5", undefined, NaN])("rejects quantity %p", (value) => {
    expect(() => assertValidUnits(value)).toThrow()
  })

  it("rejects an empty list", () => {
    expect(() => assertValidItems([])).toThrow()
  })

  it("calculates nutrition as units x per-100g values", () => {
    expect(
      calculateNutrition([
        {
          quantity: 3,
          nutrition_per_100g: { calories: 23, protein: 3, carbs: 4, fat: 0 },
        },
        { quantity: 2 },
      ])
    ).toEqual({ calories: 69, protein: 9, carbs: 12, fat: 0 })
  })
})

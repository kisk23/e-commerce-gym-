import { expect, test } from "@playwright/test"
import { dateOfBirthPayload } from "../src/lib/util/date-of-birth"
import { normalizePhoneToE164 } from "../src/lib/util/phone"
import { toSafeWeight, toWeightUnits } from "../src/modules/bundle/utils/weight"

test.describe("storefront rules", () => {
  test("never goes below 500g per custom item", () => {
    for (const input of [-100, 0, 100, 499, Number.NaN]) {
      expect(toSafeWeight(input)).toBe(500)
      expect(toWeightUnits(input)).toBe(5)
    }

    expect(toSafeWeight(640)).toBe(600)
    expect(toWeightUnits(1200)).toBe(12)
  })

  test("accepts only valid phone numbers", () => {
    expect(normalizePhoneToE164("050 123 4567")).toBe("+971501234567")

    for (const input of ["", "12345", "abc", "+971 12"]) {
      expect(normalizePhoneToE164(input)).toBeNull()
    }
  })

  test("sends a date of birth only with consent", () => {
    expect(dateOfBirthPayload(false, "1990-05-17")).toBeNull()
    expect(dateOfBirthPayload(true, "")).toBeNull()
    expect(dateOfBirthPayload(true, "1990-05-17")).toEqual({
      date_of_birth: "1990-05-17",
      consent: true,
    })
  })
})

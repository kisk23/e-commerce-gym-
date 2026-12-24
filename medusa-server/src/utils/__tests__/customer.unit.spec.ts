import { mergeMetadata } from "@medusajs/framework/utils"
import {
  buildDateOfBirthMetadata,
  dateOfBirthRemovalMetadata,
} from "../customer-date-of-birth"
import { normalizePhoneToE164 } from "../phone"
import { ensureSubscriberPhone } from "../subscriber-phone"

describe("normalizePhoneToE164", () => {
  it.each([
    ["0501234567", "+971501234567"],
    ["501234567", "+971501234567"],
    ["971501234567", "+971501234567"],
    ["00971 50 123 4567", "+971501234567"],
    ["+971 (0) 50-123-4567", "+971501234567"],
    ["04 123 4567", "+97141234567"],
    ["+44 20 7946 0958", "+442079460958"],
  ])("normalizes %s", (input, expected) => {
    expect(normalizePhoneToE164(input)).toBe(expected)
  })

  it.each(["", "abc", "12345", "050123456", "+971123", "0501234567x", null])(
    "rejects %p",
    (input) => {
      expect(normalizePhoneToE164(input)).toBeNull()
    }
  )
})

describe("ensureSubscriberPhone", () => {
  const service = (phone: string | null) =>
    ({
      retrieveCustomer: jest.fn().mockResolvedValue({ phone }),
      updateCustomers: jest.fn(),
    } as any)

  it("saves the normalized number", async () => {
    const customers = service("050 123 4567")

    await expect(ensureSubscriberPhone(customers, "cus_1")).resolves.toBe(
      "+971501234567"
    )
    expect(customers.updateCustomers).toHaveBeenCalledWith("cus_1", {
      phone: "+971501234567",
    })
  })

  it("rejects a customer without a phone", async () => {
    await expect(ensureSubscriberPhone(service(null), "cus_1")).rejects.toThrow(
      "valid phone number"
    )
  })
})

describe("date of birth", () => {
  const now = new Date("2026-12-24T10:00:00Z")

  it("stores the date with a server consent time", () => {
    expect(
      buildDateOfBirthMetadata(
        { date_of_birth: "1990-05-17", consent: true },
        now
      )
    ).toEqual({
      date_of_birth: "1990-05-17",
      date_of_birth_consent_at: now.toISOString(),
    })
  })

  it.each([
    [{ date_of_birth: "1990-05-17", consent: false }],
    [{ date_of_birth: "1990-02-30", consent: true }],
    [{ date_of_birth: "2027-01-01", consent: true }],
    [{ date_of_birth: "1900-01-01", consent: true }],
  ])("rejects %p", (input) => {
    expect(() => buildDateOfBirthMetadata(input, now)).toThrow()
  })

  it("removes both keys on withdrawal and keeps the rest", () => {
    expect(
      mergeMetadata(
        {
          date_of_birth: "1990-05-17",
          date_of_birth_consent_at: now.toISOString(),
          other: "kept",
        },
        dateOfBirthRemovalMetadata()
      )
    ).toEqual({ other: "kept" })
  })
})

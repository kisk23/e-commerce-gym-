import { MedusaError } from "@medusajs/framework/utils"
import type { ICustomerModuleService } from "@medusajs/types"
import { isCalendarDate } from "./calendar-date"

export const DATE_OF_BIRTH_KEY = "date_of_birth"
export const DATE_OF_BIRTH_CONSENT_KEY = "date_of_birth_consent_at"

const MAX_AGE_YEARS = 120

type CustomerWriter = Pick<ICustomerModuleService, "updateCustomers">

const invalid = (message: string): never => {
  throw new MedusaError(MedusaError.Types.INVALID_DATA, message)
}

/** Builds the metadata to store. The consent time is always set by the server. */
export const buildDateOfBirthMetadata = (
  input: { date_of_birth: unknown; consent: unknown },
  now: Date = new Date()
) => {
  if (input.consent !== true) {
    invalid("consent is required to store a date of birth")
  }

  const value = input.date_of_birth

  if (!isCalendarDate(value)) {
    return invalid("date_of_birth must be a real date as YYYY-MM-DD")
  }

  const today = now.toISOString().slice(0, 10)
  const oldest = `${now.getUTCFullYear() - MAX_AGE_YEARS}${today.slice(4)}`

  if (value > today || value < oldest) {
    invalid("date_of_birth is out of range")
  }

  return {
    [DATE_OF_BIRTH_KEY]: value,
    [DATE_OF_BIRTH_CONSENT_KEY]: now.toISOString(),
  }
}

/** Medusa merges metadata, and an empty string removes the key. */
export const dateOfBirthRemovalMetadata = () => ({
  [DATE_OF_BIRTH_KEY]: "",
  [DATE_OF_BIRTH_CONSENT_KEY]: "",
})

export const setCustomerDateOfBirth = (
  customerService: CustomerWriter,
  customerId: string,
  input: { date_of_birth: unknown; consent: unknown }
) =>
  customerService.updateCustomers(customerId, {
    metadata: buildDateOfBirthMetadata(input),
  })

/** Deletes both the date and the consent time. */
export const withdrawDateOfBirthConsent = (
  customerService: CustomerWriter,
  customerId: string
) =>
  customerService.updateCustomers(customerId, {
    metadata: dateOfBirthRemovalMetadata(),
  })

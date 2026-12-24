// TODO: this wording is a placeholder awaiting approval.
// TODO: add the Arabic version.
export const DOB_CONSENT_TEXT =
  "I agree that Elvar may store my date of birth. I can withdraw this at any time from my profile."

/** A date of birth is only sent when the box is ticked and a date is chosen. */
export const dateOfBirthPayload = (consent: boolean, date: string) =>
  consent && date ? { date_of_birth: date, consent: true as const } : null

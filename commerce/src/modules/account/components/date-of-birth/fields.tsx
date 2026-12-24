"use client"

import { DOB_CONSENT_TEXT } from "@lib/util/date-of-birth"

type Props = {
  consent: boolean
  date: string
  onConsentChange: (_consent: boolean) => void
  onDateChange: (_date: string) => void
}

/** Optional date of birth: the date stays disabled until consent is ticked. */
export default function DateOfBirthFields({
  consent,
  date,
  onConsentChange,
  onDateChange,
}: Props) {
  return (
    <fieldset className="flex flex-col gap-2 text-small-regular">
      <label className="flex items-start gap-2">
        <input
          type="checkbox"
          name="dob_consent"
          className="mt-1"
          checked={consent}
          onChange={(event) => onConsentChange(event.target.checked)}
          data-testid="dob-consent"
        />
        <span>{DOB_CONSENT_TEXT}</span>
      </label>
      <label className="flex flex-col gap-1">
        <span>Date of birth (optional)</span>
        <input
          type="date"
          name="date_of_birth"
          className="h-11 rounded-md border border-ui-border-base px-4 disabled:opacity-50"
          value={date}
          disabled={!consent}
          onChange={(event) => onDateChange(event.target.value)}
          data-testid="dob-input"
        />
      </label>
    </fieldset>
  )
}

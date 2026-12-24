"use client"

import { saveDateOfBirth, withdrawDateOfBirth } from "@lib/data/date-of-birth"
import { dateOfBirthPayload } from "@lib/util/date-of-birth"
import { Button } from "@medusajs/ui"
import { useState } from "react"
import DateOfBirthFields from "./fields"

export default function ProfileDateOfBirth({ stored }: { stored: string }) {
  const [saved, setSaved] = useState(stored)
  const [consent, setConsent] = useState(!!stored)
  const [date, setDate] = useState(stored)
  const [message, setMessage] = useState("")
  const [busy, setBusy] = useState(false)

  const run = async (next: string) => {
    setBusy(true)
    setMessage("")
    const result = next
      ? await saveDateOfBirth(next)
      : await withdrawDateOfBirth()
    setBusy(false)

    if (!result.ok) {
      setMessage(result.error)
      return
    }

    setSaved(next)
    setDate(next)
    setConsent(!!next)
    setMessage(
      next
        ? "Date of birth saved."
        : "Consent withdrawn. Your date of birth was deleted."
    )
  }

  // z-10 keeps this above the collapsed edit form of the section before it,
  // which would otherwise swallow clicks.
  return (
    <div className="relative z-10 flex flex-col gap-4" data-testid="profile-dob">
      <DateOfBirthFields
        consent={consent}
        date={date}
        onConsentChange={(next) => {
          setConsent(next)

          if (!next) {
            setDate("")
          }
        }}
        onDateChange={setDate}
      />
      <div className="flex gap-2">
        <Button
          type="button"
          isLoading={busy}
          disabled={!dateOfBirthPayload(consent, date) || date === saved}
          onClick={() => run(date)}
          data-testid="dob-save"
        >
          Save
        </Button>
        {saved && (
          <Button
            type="button"
            variant="secondary"
            disabled={busy}
            onClick={() => run("")}
            data-testid="dob-withdraw"
          >
            Withdraw consent
          </Button>
        )}
      </div>
      {message && (
        <p role="status" className="text-small-regular">
          {message}
        </p>
      )}
    </div>
  )
}

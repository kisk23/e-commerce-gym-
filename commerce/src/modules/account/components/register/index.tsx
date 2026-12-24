"use client"

import { useActionState, useState } from "react"
import DateOfBirthFields from "@modules/account/components/date-of-birth/fields"
import Input from "@modules/common/components/input"
import { LOGIN_VIEW } from "@modules/account/templates/login-template"
import ErrorMessage from "@modules/checkout/components/error-message"
import { SubmitButton } from "@modules/checkout/components/submit-button"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { signup } from "@lib/data/customer"

type Props = {
  setCurrentView: (_view: LOGIN_VIEW) => void
  redirectTo?: string
}

const Register = ({ setCurrentView, redirectTo }: Props) => {
  const [message, formAction] = useActionState(signup, null)
  const isSuccess = message?.type === "success"
  const [dobConsent, setDobConsent] = useState(false)
  const [dob, setDob] = useState("")

  return (
    <div
      className="max-w-sm flex flex-col items-center mx-auto lg:mx-0"
      data-testid="register-page"
    >
      <h1 className="text-large-semi uppercase mb-6">
        Become a Medusa Store Member
      </h1>
      <p className="text-center text-base-regular text-ui-fg-base mb-4">
        Create your Medusa Store Member profile, and get access to an enhanced
        shopping experience.
      </p>
      <form className="w-full flex flex-col" action={formAction}>
        <div className="flex flex-col w-full gap-y-2">
          <input type="hidden" name="redirect" value={redirectTo ?? "/"} />

          <Input
            label="First name"
            name="first_name"
            required
            autoComplete="given-name"
            data-testid="first-name-input"
          />
          <Input
            label="Last name"
            name="last_name"
            required
            autoComplete="family-name"
            data-testid="last-name-input"
          />
          <Input
            label="Email"
            name="email"
            required
            type="email"
            autoComplete="email"
            data-testid="email-input"
          />
          <Input
            label="Phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            data-testid="phone-input"
          />
          <DateOfBirthFields
            consent={dobConsent}
            date={dob}
            onConsentChange={(next) => {
              setDobConsent(next)

              if (!next) {
                setDob("")
              }
            }}
            onDateChange={setDob}
          />
          <Input
            label="Password"
            name="password"
            required
            type="password"
            autoComplete="new-password"
            data-testid="password-input"
          />
        </div>
        {isSuccess ? (
          <div
            className="pt-2 text-green-700 text-small-regular"
            data-testid="register-success"
          >
            <span>{message.message}</span>
          </div>
        ) : (
          <ErrorMessage
            error={message?.message || null}
            data-testid="register-error"
          />
        )}
        <span className="text-center text-ui-fg-base text-small-regular mt-6">
          By creating an account, you agree to Medusa Store&apos;s{" "}
          <LocalizedClientLink
            href="/content/privacy-policy"
            className="underline"
          >
            Privacy Policy
          </LocalizedClientLink>{" "}
          and{" "}
          <LocalizedClientLink
            href="/content/terms-of-use"
            className="underline"
          >
            Terms of Use
          </LocalizedClientLink>
          .
        </span>
        <SubmitButton className="w-full mt-6" data-testid="register-button">
          Join
        </SubmitButton>
      </form>
      <span className="text-center text-ui-fg-base text-small-regular mt-6">
        Already a member?{" "}
        <button
          onClick={() => setCurrentView(LOGIN_VIEW.SIGN_IN)}
          className="underline"
        >
          Sign in
        </button>
        .
      </span>
    </div>
  )
}

export default Register

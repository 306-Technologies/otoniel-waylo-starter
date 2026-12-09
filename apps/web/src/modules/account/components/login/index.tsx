import { login } from "@/lib/data/customer"
import ErrorMessage from "@/modules/checkout/components/error-message"
import { SubmitButton } from "@/modules/checkout/components/submit-button"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import {
  ArrowRightIcon,
  EyeIcon,
  EyeOffIcon,
  LockIcon,
  MailIcon,
} from "lucide-react"
import { useActionState, useState } from "react"

/** Filled field shell (Figma "Login page · Workshop"); shared with the register form. */
export const FIELD =
  "flex h-12 items-center gap-2.5 rounded-xl bg-muted px-3.5 text-foreground ring-foreground transition focus-within:bg-card focus-within:ring-2"
export const INPUT =
  "min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"

/**
 * Sign in (Figma "Login page · Workshop"). Email and password only: magic links, SSO, Google,
 * password reset and "keep me signed in" aren't built yet, so the design's controls for them
 * are left out.
 */
const Login = () => {
  const [message, formAction] = useActionState(login, null)
  const [showPassword, setShowPassword] = useState(false)

  return (
    <div className="flex w-full flex-col gap-6" data-testid="login-page">
      <div className="flex flex-col gap-3">
        <h1 className="font-display text-5xl leading-none text-foreground">
          Sign in to your trade account
        </h1>
        <p className="text-base text-muted-foreground">
          Your contract prices, saved lists and order history are waiting.
        </p>
      </div>

      <form className="flex flex-col gap-6" action={formAction}>
        <div className="flex flex-col gap-2">
          <label htmlFor="login-email" className="text-ui font-medium">
            Work email
          </label>
          <div className={FIELD}>
            <MailIcon
              aria-hidden
              size={16}
              className="shrink-0 text-muted-foreground"
            />
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              placeholder="you@company.com"
              className={INPUT}
              data-testid="email-input"
            />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="login-password" className="text-ui font-medium">
            Password
          </label>
          <div className={FIELD}>
            <LockIcon
              aria-hidden
              size={16}
              className="shrink-0 text-muted-foreground"
            />
            <input
              id="login-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              className={INPUT}
              data-testid="password-input"
            />
            <button
              type="button"
              onClick={() => setShowPassword((shown) => !shown)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              className="-mr-1 rounded p-1 text-muted-foreground outline-none hover:text-foreground focus-visible:shadow-focus"
            >
              {showPassword ? (
                <EyeOffIcon aria-hidden size={16} />
              ) : (
                <EyeIcon aria-hidden size={16} />
              )}
            </button>
          </div>
        </div>

        <ErrorMessage error={message} data-testid="login-error-message" />

        <SubmitButton
          data-testid="sign-in-button"
          className="w-full gap-2 rounded-xl py-3.5 text-base font-semibold"
        >
          Sign in
          <ArrowRightIcon aria-hidden size={16} />
        </SubmitButton>
      </form>

      <p className="flex flex-wrap justify-center gap-1.5 text-sm">
        <span className="text-muted-foreground">Just browsing?</span>
        <LocalizedClientLink
          href="/store"
          className="font-semibold text-foreground hover:underline"
        >
          Continue to the store
        </LocalizedClientLink>
      </p>
    </div>
  )
}

export default Login

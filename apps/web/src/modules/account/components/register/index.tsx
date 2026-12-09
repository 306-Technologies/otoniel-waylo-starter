import { Checkbox } from "@waylo-commerce/ui/components/checkbox"
import { currencySymbolMap } from "@/lib/constants"
import { signup } from "@/lib/data/customer"
import ErrorMessage from "@/modules/checkout/components/error-message"
import { SubmitButton } from "@/modules/checkout/components/submit-button"
import { FIELD, INPUT } from "@/modules/account/components/login"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { HttpTypes } from "@medusajs/types"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@waylo-commerce/ui/components/select"
import { ArrowRightIcon, EyeIcon, EyeOffIcon } from "lucide-react"
import { type ChangeEvent, useActionState, useState } from "react"

type Props = {
  regions: HttpTypes.StoreRegion[]
}

interface FormData {
  email: string
  first_name: string
  last_name: string
  company_name: string
  password: string
  company_phone: string
  company_tax_id: string
  currency_code: string
}

const initialFormData: FormData = {
  email: "",
  first_name: "",
  last_name: "",
  company_name: "",
  password: "",
  company_phone: "",
  company_tax_id: "",
  currency_code: "",
}

const Register = ({ regions }: Props) => {
  const [message, formAction] = useActionState(signup, null)
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [formData, setFormData] = useState<FormData>(initialFormData)
  const [showPassword, setShowPassword] = useState(false)

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleSelectChange = (name: keyof FormData) => (value: string) => {
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const isValid =
    termsAccepted &&
    !!formData.email &&
    !!formData.first_name &&
    !!formData.last_name &&
    !!formData.company_name &&
    !!formData.password

  const currencies = regions.map((region) => region.currency_code)

  const field = (
    name: Exclude<keyof FormData, "currency_code">,
    label: string,
    {
      required = false,
      type = "text",
      autoComplete,
      placeholder: hint,
    }: {
      required?: boolean
      type?: string
      autoComplete?: string
      placeholder?: string
    } = {}
  ) => (
    <div className="flex flex-col gap-2">
      <label htmlFor={`register-${name}`} className="text-ui font-medium">
        {label}
        {!required && (
          <span className="font-normal text-muted-foreground"> (optional)</span>
        )}
      </label>
      <div className={FIELD}>
        <input
          id={`register-${name}`}
          name={name}
          type={type === "password" && showPassword ? "text" : type}
          required={required}
          autoComplete={autoComplete}
          placeholder={hint}
          className={INPUT}
          value={formData[name]}
          onChange={handleChange}
          data-testid={`${name.replace(/_/g, "-")}-input`}
        />
        {type === "password" && (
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
        )}
      </div>
    </div>
  )

  return (
    <div className="flex w-full flex-col gap-6" data-testid="register-page">
      <div className="flex flex-col gap-3">
        <h1 className="font-display text-5xl leading-none text-foreground">
          Create your company account
        </h1>
        <p className="text-base text-muted-foreground">
          Apply for trade pricing, invoicing and team ordering.
        </p>
      </div>

      <form className="flex flex-col gap-6" action={formAction}>
        <div className="flex flex-col gap-4">
          {field("email", "Work email", {
            required: true,
            type: "email",
            autoComplete: "email",
            placeholder: "you@company.com",
          })}
          <div className="grid gap-4 xsmall:grid-cols-2">
            {field("first_name", "First name", {
              required: true,
              autoComplete: "given-name",
            })}
            {field("last_name", "Last name", {
              required: true,
              autoComplete: "family-name",
            })}
          </div>
          {field("company_name", "Company name", {
            required: true,
            autoComplete: "organization",
          })}
          {field("password", "Password", {
            required: true,
            type: "password",
            autoComplete: "new-password",
          })}
          <div className="grid gap-4 xsmall:grid-cols-2">
            {field("company_phone", "Company phone", {
              type: "tel",
              autoComplete: "tel",
            })}
            {field("company_tax_id", "Tax ID")}
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="register-currency" className="text-ui font-medium">
              Currency
              <span className="font-normal text-muted-foreground">
                {" "}
                (optional)
              </span>
            </label>
            <Select
              name="currency_code"
              autoComplete="currency"
              value={formData.currency_code}
              onValueChange={handleSelectChange("currency_code")}
            >
              <SelectTrigger
                id="register-currency"
                className="h-12 rounded-xl px-3.5 text-base"
                data-testid="company-currency-input"
              >
                <SelectValue placeholder="Defaults to the store currency" />
              </SelectTrigger>
              <SelectContent>
                {[...new Set(currencies)].map((currency) => (
                  <SelectItem key={currency} value={currency}>
                    {currency.toUpperCase()} ({currencySymbolMap[currency]})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <label className="flex items-center gap-2 text-ui text-muted-foreground">
          <Checkbox
            name="terms"
            checked={termsAccepted}
            onCheckedChange={(checked) => setTermsAccepted(!!checked)}
            data-testid="terms-checkbox"
          />
          <span>
            I agree to the{" "}
            <LocalizedClientLink
              href="/terms-of-sale"
              target="_blank"
              className="font-medium text-foreground hover:underline"
            >
              terms and conditions
            </LocalizedClientLink>
          </span>
        </label>

        <ErrorMessage error={message} data-testid="register-error" />

        <SubmitButton
          data-testid="register-button"
          disabled={!isValid}
          className="w-full gap-2 rounded-xl py-3.5 text-base font-semibold"
        >
          Create account
          <ArrowRightIcon aria-hidden size={16} />
        </SubmitButton>
      </form>

    </div>
  )
}

export default Register

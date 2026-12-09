import { Checkbox } from "@waylo-commerce/ui/components/checkbox"
import { fieldStyles, Input } from "@waylo-commerce/ui/components/input"
import { Label } from "@waylo-commerce/ui/components/label"
import { Text } from "@waylo-commerce/ui/components/text"
import { cn } from "@waylo-commerce/ui/lib/utils"
import type { ChangeEvent, InputHTMLAttributes } from "react"
import type { BankAccountType, BankDetails, CardDetails } from "@/lib/waylo-pay/accept-js"

export const EMPTY_CARD: CardDetails = { cardNumber: "", month: "", year: "", cardCode: "", zip: "" }

export const EMPTY_BANK: BankDetails = {
  nameOnAccount: "",
  routingNumber: "",
  accountNumber: "",
  accountType: "businessChecking",
}

const digits = (value: string) => value.replace(/\D/g, "")

export const isCardComplete = (card: CardDetails) => {
  const month = Number(card.month)
  return (
    digits(card.cardNumber).length >= 13 &&
    month >= 1 &&
    month <= 12 &&
    /^\d{4}$/.test(card.year) &&
    /^\d{3,4}$/.test(card.cardCode)
  )
}

export const isBankComplete = (bank: BankDetails) =>
  bank.nameOnAccount.trim().length > 0 &&
  digits(bank.routingNumber).length === 9 &&
  digits(bank.accountNumber).length >= 4

const ACCOUNT_TYPES: { value: BankAccountType; label: string }[] = [
  { value: "businessChecking", label: "Business checking" },
  { value: "checking", label: "Personal checking" },
  { value: "savings", label: "Savings" },
]

// No `name` attributes: card and bank numbers must never be part of a form submission.
const Field = ({
  id,
  label,
  className,
  ...props
}: { id: string; label: string } & Omit<InputHTMLAttributes<HTMLInputElement>, "size" | "name">) => (
  <div className={cn("flex flex-col gap-y-1", className)}>
    <Label htmlFor={id} className="text-sm">
      {label}
    </Label>
    <Input id={id} {...props} />
  </div>
)

export function CardFields({
  value,
  onChange,
}: {
  value: CardDetails
  onChange: (value: CardDetails) => void
}) {
  const set = (key: keyof CardDetails) => (event: ChangeEvent<HTMLInputElement>) =>
    onChange({ ...value, [key]: event.target.value })

  return (
    <div className="mt-5 grid grid-cols-2 gap-3 max-w-md" data-testid="card-fields">
      <Field
        id="card-number"
        label="Card number"
        className="col-span-2"
        inputMode="numeric"
        autoComplete="cc-number"
        maxLength={23}
        value={value.cardNumber}
        onChange={set("cardNumber")}
      />
      <Field id="card-month" label="Month (MM)" inputMode="numeric" autoComplete="cc-exp-month" maxLength={2} value={value.month} onChange={set("month")} />
      <Field id="card-year" label="Year (YYYY)" inputMode="numeric" autoComplete="cc-exp-year" maxLength={4} value={value.year} onChange={set("year")} />
      <Field id="card-code" label="Security code" inputMode="numeric" autoComplete="cc-csc" maxLength={4} value={value.cardCode} onChange={set("cardCode")} />
      <Field id="card-zip" label="Billing ZIP" autoComplete="postal-code" maxLength={10} value={value.zip} onChange={set("zip")} />
      <Text className="col-span-2 text-xs text-muted-foreground">
        Your card details go straight to our payment processor and are never stored by this store.
      </Text>
    </div>
  )
}

export function BankFields({
  value,
  onChange,
  consentText,
  consented,
  onConsentChange,
}: {
  value: BankDetails
  onChange: (value: BankDetails) => void
  consentText: string
  consented: boolean
  onConsentChange: (consented: boolean) => void
}) {
  const set = (key: Exclude<keyof BankDetails, "accountType">) => (event: ChangeEvent<HTMLInputElement>) =>
    onChange({ ...value, [key]: event.target.value })

  return (
    <div className="mt-5 grid grid-cols-2 gap-3 max-w-md" data-testid="bank-fields">
      <Field id="bank-name" label="Name on account" className="col-span-2" autoComplete="name" maxLength={22} value={value.nameOnAccount} onChange={set("nameOnAccount")} />
      <Field id="bank-routing" label="Routing number" inputMode="numeric" maxLength={9} value={value.routingNumber} onChange={set("routingNumber")} />
      <Field id="bank-account" label="Account number" inputMode="numeric" maxLength={17} value={value.accountNumber} onChange={set("accountNumber")} />
      <div className="col-span-2 flex flex-col gap-y-1">
        <Label htmlFor="bank-account-type" className="text-sm">
          Account type
        </Label>
        <select
          id="bank-account-type"
          className={cn(fieldStyles, "h-8 px-2 text-ui")}
          value={value.accountType}
          onChange={(event) => {
            const accountType = ACCOUNT_TYPES.find((type) => type.value === event.target.value)?.value
            if (accountType) onChange({ ...value, accountType })
          }}
        >
          {ACCOUNT_TYPES.map((type) => (
            <option key={type.value} value={type.value}>
              {type.label}
            </option>
          ))}
        </select>
      </div>
      <label className="col-span-2 flex items-start gap-x-2 text-sm" htmlFor="ach-consent">
        <Checkbox
          id="ach-consent"
          checked={consented}
          onCheckedChange={(checked) => onConsentChange(checked === true)}
          data-testid="ach-consent-checkbox"
        />
        <span>{consentText}</span>
      </label>
    </div>
  )
}

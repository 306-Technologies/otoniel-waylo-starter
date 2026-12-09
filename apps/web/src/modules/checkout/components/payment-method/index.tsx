import { StatusBadge } from "@waylo-commerce/ui/components/badge"
import { Input } from "@waylo-commerce/ui/components/input"
import { toast } from "@waylo-commerce/ui/components/toaster"
import { CreditCardIcon } from "lucide-react"
import {
  isInvoice,
  isManual,
  isPaypal,
  isStripeLike,
  paymentInfoMap,
} from "@/lib/constants"
import { initiatePaymentSession, updateCart } from "@/lib/data/cart"
import CheckoutSection, {
  OptionCard,
  RadioDot,
} from "@/modules/checkout/components/checkout-section"
import { StripeContext } from "@/modules/checkout/components/payment-wrapper"
import type { B2BCart, StoreCompanyCredit } from "@/types"
import type { HttpTypes } from "@medusajs/types"
import { CardElement } from "@stripe/react-stripe-js"
import type { StripeCardElementOptions } from "@stripe/stripe-js"
import { useContext, useState, type ReactNode } from "react"

const CARD_OPTIONS: StripeCardElementOptions = {
  classes: {
    base: "block w-full rounded-xl bg-muted/60 px-3.5 py-3",
    focus: "shadow-focus",
  },
}

const describe = (
  providerId: string,
  credit: StoreCompanyCredit | null
): string => {
  if (isInvoice(providerId)) {
    return credit?.status === "active"
      ? `Pay within ${credit.terms_days} days of the invoice.`
      : "Pay when the invoice arrives."
  }
  if (isStripeLike(providerId)) return "Visa, Mastercard, Amex. Paid now."
  if (isPaypal(providerId)) return "Pay with your PayPal account."
  if (isManual(providerId)) return "Settled outside the store."
  return ""
}

// Saved to the cart's metadata; Medusa copies it to the order.
const FIELDS = [
  { key: "po_number", label: "PO number", placeholder: "e.g. PO-2026-0418" },
  {
    key: "invoice_recipient",
    label: "Invoice email",
    placeholder: "accounts@yourcompany.com",
  },
  { key: "cost_center", label: "Cost centre", placeholder: "e.g. Site 12" },
] as const

const MetadataField = ({
  cart,
  field,
  disabled,
}: {
  cart: B2BCart
  field: (typeof FIELDS)[number]
  disabled: boolean
}) => {
  const saved =
    typeof cart.metadata?.[field.key] === "string"
      ? String(cart.metadata[field.key])
      : ""
  const [value, setValue] = useState(saved)

  const save = async () => {
    const next = value.trim()
    if (next === saved) return
    try {
      await updateCart({ metadata: { ...cart.metadata, [field.key]: next } })
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : `Couldn't save ${field.label}`
      )
    }
  }

  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-ui font-medium">{field.label}</span>
      <Input
        className="w-full"
        name={field.key}
        value={value}
        maxLength={100}
        placeholder={field.placeholder}
        disabled={disabled}
        onChange={(e) => setValue(e.target.value)}
        onBlur={save}
        data-testid={`${field.key}-input`}
      />
    </label>
  )
}

/** Payment provider cards and the order references (Figma "Section/Payment"). */
const PaymentMethod = ({
  cart,
  methods,
  credit,
  locked,
}: {
  cart: B2BCart
  methods: HttpTypes.StorePaymentProvider[]
  credit: StoreCompanyCredit | null
  locked: boolean
}) => {
  const activeSession = cart.payment_collection?.payment_sessions?.find(
    (session) => session.status === "pending"
  )
  const [selected, setSelected] = useState(activeSession?.provider_id ?? "")
  const [saving, setSaving] = useState(false)
  const stripeReady = useContext(StripeContext)

  const select = async (providerId: string) => {
    setSelected(providerId)
    if (activeSession?.provider_id === providerId) return
    setSaving(true)
    try {
      await initiatePaymentSession(cart, { provider_id: providerId })
    } catch (error) {
      setSelected(activeSession?.provider_id ?? "")
      toast.error(
        error instanceof Error ? error.message : "Couldn't set the payment"
      )
    } finally {
      setSaving(false)
    }
  }

  const sorted = [...methods].sort((a, b) => (a.id > b.id ? 1 : -1))

  return (
    <CheckoutSection step={4} title="Payment" testId="payment-method">
      <div
        role="radiogroup"
        aria-label="Payment method"
        className="grid gap-3 small:grid-cols-3"
      >
        {sorted.map((method) => {
          const info = paymentInfoMap[method.id]
          const isSelected = selected === method.id
          const badge: ReactNode = isInvoice(method.id) && (
            <StatusBadge color="orange">Account</StatusBadge>
          )
          return (
            <OptionCard
              key={method.id}
              selected={isSelected}
              disabled={locked || saving}
              onSelect={() => select(method.id)}
              className="flex-col gap-3"
              testId="payment-option"
            >
              <span className="flex w-full items-center justify-between">
                <span aria-hidden className="text-muted-foreground">
                  {info?.icon ?? <CreditCardIcon size={16} />}
                </span>
                <RadioDot checked={isSelected} />
              </span>
              <span className="flex flex-col gap-1">
                <span className="flex flex-wrap items-center gap-2 font-medium">
                  {info?.title ?? method.id}
                  {badge}
                </span>
                <span className="text-ui text-muted-foreground">
                  {describe(method.id, credit)}
                </span>
              </span>
            </OptionCard>
          )
        })}
      </div>

      {stripeReady && isStripeLike(selected) && (
        <label className="flex flex-col gap-1.5">
          <span className="text-ui font-medium">Card details</span>
          <CardElement options={CARD_OPTIONS} />
        </label>
      )}

      <div className="grid gap-3 small:grid-cols-3">
        {FIELDS.map((field) => (
          <MetadataField
            key={field.key}
            cart={cart}
            field={field}
            disabled={locked}
          />
        ))}
      </div>
    </CheckoutSection>
  )
}

export default PaymentMethod

import CheckoutSection from "@/modules/checkout/components/checkout-section"
import type { B2BCustomer, StoreCompanyCredit } from "@/types"
import type { ReactNode } from "react"

const Column = ({
  label,
  title,
  detail,
}: {
  label: string
  title: ReactNode
  detail?: ReactNode
}) => (
  <div className="flex min-w-0 flex-col gap-1">
    <span className="label-mono text-2xs text-muted-foreground">{label}</span>
    <span className="truncate font-medium">{title}</span>
    {detail && (
      <span className="truncate text-ui text-muted-foreground">{detail}</span>
    )}
  </div>
)

/** Who is ordering, for which company, on what terms (Figma "Section/Company & contact"). */
const OrderContact = ({
  customer,
  credit,
}: {
  customer: B2BCustomer
  credit: StoreCompanyCredit | null
}) => {
  const company = customer.employee?.company
  const name =
    [customer.first_name, customer.last_name].filter(Boolean).join(" ") ||
    customer.email
  const onInvoice = credit?.status === "active"

  return (
    <CheckoutSection step={1} title="Company & contact" testId="order-contact">
      <div className="grid gap-4 rounded-2xl bg-muted/60 p-4 small:grid-cols-3">
        {company && (
          <Column
            label="Company"
            title={company.name}
            detail={company.tax_id ? `VAT ${company.tax_id}` : undefined}
          />
        )}
        <Column label="Ordered by" title={name} detail={customer.email} />
        {company && (
          <Column
            label="Account"
            title={onInvoice ? `Trade · Net ${credit.terms_days}` : "Trade"}
            detail={onInvoice ? "Pay by invoice" : "Pay at checkout"}
          />
        )}
      </div>
    </CheckoutSection>
  )
}

export default OrderContact

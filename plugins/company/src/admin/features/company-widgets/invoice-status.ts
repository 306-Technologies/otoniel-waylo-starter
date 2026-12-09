// Where an invoice order stands, for the order page's Invoice card.

export type InvoiceStatus = {
  label: string
  color: "green" | "orange" | "red" | "grey"
  /** When it's due, or how late it is, while something is still owed. */
  detail: string | null
}

type OrderState = { status: string; payment_status: string }
type Terms = { due_at: string; settled_at: string | null } | null

const DAY = 24 * 60 * 60 * 1000

const days = (count: number) => `${count} ${count === 1 ? "day" : "days"}`

export function invoiceStatus(order: OrderState, terms: Terms, now = new Date()): InvoiceStatus {
  if (order.status === "canceled") {
    return { label: "Canceled", color: "grey", detail: null }
  }
  if (order.payment_status === "captured" || terms?.settled_at) {
    return { label: "Paid", color: "green", detail: null }
  }

  const label = order.payment_status === "partially_captured" ? "Partly paid" : "Unpaid"
  if (!terms) {
    return { label, color: "orange", detail: null }
  }

  const left = Math.ceil((new Date(terms.due_at).getTime() - now.getTime()) / DAY)
  if (left < 0) {
    return {
      label: "Overdue",
      color: "red",
      detail: `Was due ${days(-left)} ago`,
    }
  }
  return {
    label,
    color: "orange",
    detail: left === 0 ? "Due today" : `Due in ${days(left)}`,
  }
}

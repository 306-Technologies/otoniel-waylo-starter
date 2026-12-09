import { MathBN } from "@medusajs/framework/utils"
import { addressLines } from "./address-lines"
import type { AmountValue, InvoiceOrder, InvoiceTaxLine } from "./invoice-order"

export const PAY_BY_INVOICE_PROVIDER_ID = "pp_invoice_waylo-pay"

export type InvoiceSeller = {
  company_name: string | null
  address: string | null
  tax_id: string | null
  email: string | null
  phone: string | null
  notes: string | null
}

export type InvoiceBuyerCompany = {
  name: string
  tax_id?: string | null
}

export type BuildInvoiceDocumentInput = {
  order: InvoiceOrder
  company: InvoiceBuyerCompany | null
  seller: InvoiceSeller
  number: string
  issued_at: Date | string
  due_at: Date | string | null
}

export type InvoiceDocumentItem = {
  description: string
  variant: string | null
  sku: string | null
  quantity: string
  unit_price: string
  amount: string
}

export type InvoiceDocumentTotal = {
  label: string
  amount: string
  emphasis: boolean
}

export type InvoiceDocument = {
  number: string
  issued_on: string
  due_on: string | null
  order_reference: string
  po_number: string | null
  seller: { name: string | null; lines: string[] }
  buyer: string[]
  billing_address: string[]
  shipping_address: string[]
  items: InvoiceDocumentItem[]
  totals: InvoiceDocumentTotal[]
  payment: { method: string | null; status: string }
  notes: string | null
}

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
})

export function formatInvoiceDate(value: Date | string): string {
  return dateFormatter.format(value instanceof Date ? value : new Date(value))
}

export function toAmount(value: AmountValue): number {
  return value === null || value === undefined ? 0 : MathBN.convert(value).toNumber()
}

export function formatMoney(amount: number, currencyCode: string): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currencyCode.toUpperCase(),
  }).format(amount)
}

const text = (value: string | null | undefined): string | null => {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

const present = (values: (string | null)[]): string[] =>
  values.filter((value): value is string => value !== null)

type TaxRow = { label: string; amount: number }

function addTaxLines(rows: Map<string, TaxRow>, lines: InvoiceTaxLine[] | null | undefined, taxable: number) {
  for (const line of lines ?? []) {
    const rate = toAmount(line.rate)
    const amount =
      line.total === null || line.total === undefined ? (taxable * rate) / 100 : toAmount(line.total)
    const name = text(line.description) ?? text(line.code) ?? "Tax"
    const key = `${line.code ?? ""}|${rate}|${name}`
    const row = rows.get(key) ?? { label: `${name} (${rate}%)`, amount: 0 }
    row.amount += amount
    rows.set(key, row)
  }
}

export function taxRows(order: InvoiceOrder): TaxRow[] {
  const rows = new Map<string, TaxRow>()
  for (const item of order.items ?? []) {
    addTaxLines(rows, item.tax_lines, toAmount(item.subtotal) - toAmount(item.discount_subtotal))
  }
  for (const method of order.shipping_methods ?? []) {
    addTaxLines(rows, method.tax_lines, toAmount(method.subtotal) - toAmount(method.discount_total))
  }
  return [...rows.values()]
}

function paymentMethod(order: InvoiceOrder): string | null {
  const providerId = order.payment_collections
    ?.flatMap((collection) => collection.payments ?? [])
    .map((payment) => payment.provider_id)
    .find(Boolean)

  if (!providerId) {
    return null
  }
  if (providerId === PAY_BY_INVOICE_PROVIDER_ID) {
    return "Pay by invoice"
  }
  if (providerId === "pp_system_default") {
    return "Manual payment"
  }
  return providerId.replace(/^pp_/, "").replace(/_.*$/, "")
}

function paidAmount(order: InvoiceOrder): number {
  return (order.payment_collections ?? []).reduce(
    (sum, collection) => sum + toAmount(collection.captured_amount) - toAmount(collection.refunded_amount),
    0
  )
}

function paymentStatus(total: number, paid: number): string {
  if (total > 0 && paid >= total) {
    return "Paid"
  }
  return paid > 0 ? "Partially paid" : "Not paid"
}

function sellerLines(seller: InvoiceSeller): string[] {
  const address = (seller.address ?? "")
    .split(/\r?\n/)
    .map((line) => text(line))
  const taxId = text(seller.tax_id)
  return present([
    ...address,
    text(seller.email),
    text(seller.phone),
    taxId ? `Tax ID: ${taxId}` : null,
  ])
}

function buyerLines(order: InvoiceOrder, company: InvoiceBuyerCompany | null): string[] {
  const name = text([order.customer?.first_name, order.customer?.last_name].filter(Boolean).join(" "))
  const taxId = text(company?.tax_id)
  return present([
    text(company?.name),
    name,
    text(order.customer?.email) ?? text(order.email),
    taxId ? `Tax ID: ${taxId}` : null,
  ])
}

export function buildInvoiceDocument(input: BuildInvoiceDocumentInput): InvoiceDocument {
  const { order } = input
  const money = (amount: number) => formatMoney(amount, order.currency_code)
  const total = toAmount(order.total)
  const paid = paidAmount(order)
  const discount = toAmount(order.discount_subtotal)
  const credit = toAmount(order.credit_line_total)
  const poNumber = order.metadata?.po_number

  const totals: InvoiceDocumentTotal[] = [
    { label: "Subtotal", amount: money(toAmount(order.item_subtotal)), emphasis: false },
    ...(discount > 0 ? [{ label: "Discount", amount: money(-discount), emphasis: false }] : []),
    { label: "Shipping", amount: money(toAmount(order.shipping_subtotal)), emphasis: false },
    ...taxRows(order).map((row) => ({ label: row.label, amount: money(row.amount), emphasis: false })),
    ...(credit > 0 ? [{ label: "Credit", amount: money(-credit), emphasis: false }] : []),
    { label: "Total", amount: money(total), emphasis: true },
    ...(paid > 0 ? [{ label: "Paid", amount: money(-paid), emphasis: false }] : []),
    { label: "Amount due", amount: money(Math.max(total - paid, 0)), emphasis: true },
  ]

  return {
    number: input.number,
    issued_on: formatInvoiceDate(input.issued_at),
    due_on: input.due_at ? formatInvoiceDate(input.due_at) : null,
    order_reference: `#${order.display_id}`,
    po_number: typeof poNumber === "string" ? text(poNumber) : null,
    seller: { name: text(input.seller.company_name), lines: sellerLines(input.seller) },
    buyer: buyerLines(order, input.company),
    billing_address: order.billing_address ? addressLines(order.billing_address) : [],
    shipping_address: order.shipping_address ? addressLines(order.shipping_address) : [],
    items: (order.items ?? []).map((item) => ({
      description: item.title,
      variant: text(item.subtitle),
      sku: text(item.variant_sku),
      quantity: String(toAmount(item.quantity)),
      unit_price: money(toAmount(item.unit_price)),
      amount: money(toAmount(item.subtotal)),
    })),
    totals,
    payment: { method: paymentMethod(order), status: paymentStatus(total, paid) },
    notes: text(input.seller.notes),
  }
}

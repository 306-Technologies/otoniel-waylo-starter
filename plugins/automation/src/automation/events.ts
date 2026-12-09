import type { AutomationEventDefinition, AutomationEventField } from "./types"

const field = (
  key: string,
  label: string,
  type: AutomationEventField["type"] = "string"
): AutomationEventField => ({ key, label, type })

const ORDER_FIELDS = [
  field("id", "Order ID"),
  field("display_id", "Order number", "number"),
  field("status", "Status"),
  field("email", "Customer email"),
  field("currency_code", "Currency"),
  field("total", "Total", "number"),
  field("subtotal", "Subtotal", "number"),
  field("customer_id", "Customer ID"),
  field("sales_channel_id", "Sales channel ID"),
  field("shipping_address.country_code", "Shipping country"),
  field("items.product_id", "Product IDs"),
  field("items.variant_id", "Variant IDs"),
  field("items.quantity", "Item quantities", "number"),
  field("created_at", "Placed at", "date"),
]

const CUSTOMER_FIELDS = [
  field("id", "Customer ID"),
  field("email", "Email"),
  field("first_name", "First name"),
  field("last_name", "Last name"),
  field("company_name", "Company name"),
  field("has_account", "Has an account", "boolean"),
  field("created_at", "Created at", "date"),
]

const PRODUCT_FIELDS = [
  field("id", "Product ID"),
  field("title", "Title"),
  field("handle", "Handle"),
  field("status", "Status"),
  field("created_at", "Created at", "date"),
  field("updated_at", "Updated at", "date"),
]

const QUOTE_FIELDS = [
  field("id", "Quote ID"),
  field("status", "Status"),
  field("company_id", "Company ID"),
  field("customer_id", "Customer ID"),
  field("draft_order_id", "Draft order ID"),
  field("expires_at", "Expires at", "date"),
  field("created_at", "Requested at", "date"),
]

const COMPANY_FIELDS = [
  field("id", "Company ID"),
  field("name", "Name"),
  field("email", "Email"),
  field("status", "Status"),
  field("currency_code", "Currency"),
  field("created_at", "Created at", "date"),
]

const APPROVAL_FIELDS = [
  field("id", "Approval request ID"),
  field("status", "Status"),
  field("company_id", "Company ID"),
  field("cart_id", "Cart ID"),
  field("cart_total", "Cart total", "number"),
  field("currency_code", "Currency"),
  field("required_approvals", "Approvals needed", "number"),
  field("created_at", "Requested at", "date"),
]

const events = (
  group: string,
  entity: string,
  fields: AutomationEventField[],
  list: [string, string][]
): AutomationEventDefinition[] =>
  list.map(([name, label]) => ({ name, label, group, entity, fields }))

// Every event here carries the record's `id` in its payload. The subscriber
// listens to exactly these names, so adding one here is all it takes.
export const AUTOMATION_EVENTS: AutomationEventDefinition[] = [
  ...events("Orders", "order", ORDER_FIELDS, [
    ["order.placed", "Order placed"],
    ["order.updated", "Order updated"],
    ["order.canceled", "Order canceled"],
    ["order.completed", "Order completed"],
  ]),
  ...events("Customers", "customer", CUSTOMER_FIELDS, [
    ["customer.created", "Customer created"],
    ["customer.updated", "Customer updated"],
  ]),
  ...events("Products", "product", PRODUCT_FIELDS, [
    ["product.created", "Product created"],
    ["product.updated", "Product updated"],
  ]),
  ...events("Quotes", "quote", QUOTE_FIELDS, [
    ["quote.requested", "Quote requested"],
    ["quote.sent", "Quote sent"],
    ["quote.accepted", "Quote accepted"],
    ["quote.rejected", "Quote rejected"],
  ]),
  ...events("Companies", "company", COMPANY_FIELDS, [
    ["company.created", "Company created"],
    ["company.approved", "Company approved"],
  ]),
  ...events("Approvals", "approval_request", APPROVAL_FIELDS, [
    ["approval-request.created", "Approval requested"],
    ["approval-request.approved", "Approval request approved"],
    ["approval-request.rejected", "Approval request rejected"],
  ]),
]

export const AUTOMATION_EVENT_NAMES = AUTOMATION_EVENTS.map((event) => event.name)

export const TEST_EVENT = "automation.test"

// Dotted fields under these keys are lists of records; others are one record.
const LIST_FIELDS = ["items"]

export const findAutomationEvent = (
  name: string
): AutomationEventDefinition | undefined =>
  AUTOMATION_EVENTS.find((event) => event.name === name)

// The record fields to load: the catalog keys, so payloads only carry what
// the catalog promises.
export const snapshotFields = (event: AutomationEventDefinition): string[] =>
  event.fields.map((entry) => entry.key)

export const sampleData = (
  event: AutomationEventDefinition | undefined
): Record<string, unknown> => {
  const sample = (entry: AutomationEventField): unknown => {
    if (entry.type === "number") {
      return 100
    }
    if (entry.type === "boolean") {
      return true
    }
    if (entry.type === "date") {
      return "2026-01-01T00:00:00.000Z"
    }
    return `sample_${entry.key.split(".").pop()}`
  }
  const data: Record<string, unknown> = {}
  const nested: Record<string, Record<string, unknown>> = {}
  for (const entry of event?.fields ?? [field("id", "ID")]) {
    const [head, ...rest] = entry.key.split(".")
    if (rest.length) {
      nested[head] = { ...nested[head], [rest.join(".")]: sample(entry) }
    } else {
      data[head] = sample(entry)
    }
  }
  for (const [head, entry] of Object.entries(nested)) {
    data[head] = LIST_FIELDS.includes(head) ? [entry] : entry
  }
  return data
}

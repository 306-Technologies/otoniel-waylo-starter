import type { BigNumberValue, MedusaContainer } from "@medusajs/framework/types"
import {
  ContainerRegistrationKeys,
  MathBN,
  MedusaError,
} from "@medusajs/framework/utils"
import type {
  ApprovalPerson,
  ApprovalReason,
  ApprovalRequest,
  ApprovalRequestStatus,
} from "@waylo-commerce/types"

export const approvalRequestFields = [
  "id",
  "cart_id",
  "company_id",
  "status",
  "reasons",
  "required_approvals",
  "cart_total",
  "currency_code",
  "requested_by",
  "expires_at",
  "created_at",
  "updated_at",
  "decisions.id",
  "decisions.employee_id",
  "decisions.decision",
  "decisions.note",
  "decisions.created_at",
]

type DecisionRow = {
  id: string
  employee_id: string
  decision: "approved" | "rejected"
  note: string | null
  created_at: Date | string
}

type ApprovalRequestRow = {
  id: string
  cart_id: string
  company_id: string
  status: ApprovalRequestStatus
  reasons: ApprovalReason[]
  required_approvals: number
  cart_total: BigNumberValue
  currency_code: string
  requested_by: string
  expires_at: Date | string
  created_at: Date | string
  updated_at: Date | string
  decisions: DecisionRow[] | null
}

type EmployeeRow = {
  id: string
  customer: {
    email: string
    first_name: string | null
    last_name: string | null
  } | null
}

type CartItemRow = {
  id: string
  title: string
  product_title: string | null
  variant_title: string | null
  variant_sku: string | null
  thumbnail: string | null
  quantity: BigNumberValue
  unit_price: BigNumberValue
  subtotal: BigNumberValue | null
  total: BigNumberValue | null
}

type CartRow = {
  id: string
  item_subtotal: BigNumberValue | null
  shipping_subtotal: BigNumberValue | null
  discount_total: BigNumberValue | null
  tax_total: BigNumberValue | null
  total: BigNumberValue | null
  items: CartItemRow[] | null
}

const toNumber = (value: BigNumberValue | null) =>
  MathBN.convert(value ?? 0).toNumber()
const iso = (value: Date | string) => new Date(value).toISOString()
const cartTotals = (cart: CartRow | undefined): ApprovalRequest["cart_totals"] =>
  cart
    ? {
        item_subtotal: toNumber(cart.item_subtotal),
        shipping_subtotal: toNumber(cart.shipping_subtotal),
        discount_total: toNumber(cart.discount_total),
        tax_total: toNumber(cart.tax_total),
        total: toNumber(cart.total),
      }
    : null

// Requests come from the approval module; the people behind them and the
// cart lines come from the company and cart modules, read in one batch each.
export async function toApprovalRequests(
  container: MedusaContainer,
  rows: ApprovalRequestRow[]
): Promise<ApprovalRequest[]> {
  if (!rows.length) {
    return []
  }

  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const employeeIds = [
    ...new Set(
      rows.flatMap((row) => [
        row.requested_by,
        ...(row.decisions ?? []).map((decision) => decision.employee_id),
      ])
    ),
  ]
  const [{ data: employees }, { data: carts }] = await Promise.all([
    query.graph({
      entity: "employee",
      fields: ["id", "customer.email", "customer.first_name", "customer.last_name"],
      filters: { id: employeeIds },
    }),
    query.graph({
      entity: "cart",
      // Medusa computes line totals only when cart-level totals are
      // requested too; `items.total` alone comes back empty.
      fields: [
        "id",
        "item_subtotal",
        "shipping_subtotal",
        "discount_total",
        "tax_total",
        "total",
        "items.id",
        "items.title",
        "items.product_title",
        "items.variant_title",
        "items.variant_sku",
        "items.thumbnail",
        "items.quantity",
        "items.unit_price",
        "items.subtotal",
        "items.total",
      ],
      filters: { id: [...new Set(rows.map((row) => row.cart_id))] },
    }),
  ])
  const employeeRows: EmployeeRow[] = employees
  const cartRows: CartRow[] = carts
  const people = new Map(employeeRows.map((row) => [row.id, row]))
  const cartsById = new Map(cartRows.map((row) => [row.id, row]))
  const person = (employeeId: string): ApprovalPerson => {
    const customer = people.get(employeeId)?.customer ?? null
    return {
      employee_id: employeeId,
      email: customer?.email ?? null,
      first_name: customer?.first_name ?? null,
      last_name: customer?.last_name ?? null,
    }
  }

  return rows.map((row) => {
    const decisions = [...(row.decisions ?? [])].sort(
      (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    )

    return {
      id: row.id,
      cart_id: row.cart_id,
      company_id: row.company_id,
      status: row.status,
      reasons: row.reasons,
      required_approvals: row.required_approvals,
      approvals_count: decisions.filter((d) => d.decision === "approved").length,
      cart_total: toNumber(row.cart_total),
      currency_code: row.currency_code,
      requested_by: person(row.requested_by),
      expires_at: iso(row.expires_at),
      decisions: decisions.map((decision) => ({
        id: decision.id,
        decision: decision.decision,
        note: decision.note,
        approver: person(decision.employee_id),
        created_at: iso(decision.created_at),
      })),
      items: (cartsById.get(row.cart_id)?.items ?? []).map((item) => ({
        id: item.id,
        title: item.product_title ?? item.title,
        variant_title: item.variant_title,
        variant_sku: item.variant_sku,
        thumbnail: item.thumbnail,
        quantity: toNumber(item.quantity),
        unit_price: toNumber(item.unit_price),
        subtotal: toNumber(item.subtotal),
        total: toNumber(item.total),
      })),
      cart_totals: cartTotals(cartsById.get(row.cart_id)),
      created_at: iso(row.created_at),
      updated_at: iso(row.updated_at),
    }
  })
}

export type ApprovalRequestFilters = {
  id?: string | string[]
  company_id?: string
  requested_by?: string
  status?: ApprovalRequestStatus | ApprovalRequestStatus[]
}

export async function listApprovalRequests(
  container: MedusaContainer,
  filters: ApprovalRequestFilters,
  pagination: { skip: number; take?: number; order?: Record<string, string> }
): Promise<{ approval_requests: ApprovalRequest[]; count: number }> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data, metadata } = await query.graph({
    entity: "approval_request",
    fields: approvalRequestFields,
    filters,
    pagination: {
      skip: pagination.skip,
      take: pagination.take,
      order: pagination.order ?? { created_at: "DESC" },
    },
  })
  const rows: ApprovalRequestRow[] = data

  return {
    approval_requests: await toApprovalRequests(container, rows),
    count: metadata?.count ?? rows.length,
  }
}

export async function retrieveApprovalRequest(
  container: MedusaContainer,
  filters: ApprovalRequestFilters & { id: string }
): Promise<ApprovalRequest> {
  const {
    approval_requests: [request],
  } = await listApprovalRequests(container, filters, { skip: 0, take: 1 })

  if (!request) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      `Approval request with id ${filters.id} was not found`
    )
  }

  return request
}

import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { getCompanyMembership } from "@waylo-commerce/company/membership"
import {
  buildInvoiceDocument,
  type InvoiceBuyerCompany,
  type InvoiceDocument,
} from "../../../invoices/build-invoice-document"
import { INVOICE_ORDER_FIELDS, type InvoiceOrder } from "../../../invoices/invoice-order"
import { getHighestInvoiceNumber, getInvoiceSettings } from "../../../invoices/invoice-settings"
import { formatInvoiceNumber, nextDisplayNumber } from "../../../invoices/numbering"
import { INVOICE_MODULE } from "../../../modules/invoice"
import type InvoiceModuleService from "../../../modules/invoice/service"

// `issue` on order placed: only a new invoice. `refresh` on order changes: only an existing one.
// `generate` from the admin: either.
export type IssueOrderInvoiceMode = "issue" | "refresh" | "generate"

export type PrepareOrderInvoiceInput = {
  order_id: string
  mode: IssueOrderInvoiceMode
}

export type ExistingInvoice = {
  id: string
  file_id: string
  status: "latest" | "stale"
  generated_at: string
}

export type PreparedOrderInvoice = {
  action: "skip" | "create" | "replace"
  order_id: string
  existing: ExistingInvoice | null
  display_number: number
  number: string
  issued_at: string
  document: InvoiceDocument | null
  logo_file_id: string | null
}

const skipped = (input: PrepareOrderInvoiceInput, existing: ExistingInvoice | null): PreparedOrderInvoice => ({
  action: "skip",
  order_id: input.order_id,
  existing,
  display_number: 0,
  number: "",
  issued_at: new Date().toISOString(),
  document: null,
  logo_file_id: null,
})

async function buyerCompany(container: MedusaContainer, order: InvoiceOrder): Promise<InvoiceBuyerCompany | null> {
  if (order.company) {
    return order.company
  }
  if (!order.customer_id) {
    return null
  }
  // The company link is written by another subscriber of order.placed, so it may not exist yet.
  const membership = await getCompanyMembership(container, order.customer_id)
  if (!membership) {
    return null
  }
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "company",
    fields: ["name", "tax_id"],
    filters: { id: membership.company_id },
  })
  const [company]: InvoiceBuyerCompany[] = data
  return company ?? null
}

async function netTermsDueAt(container: MedusaContainer, orderId: string): Promise<Date | null> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "net_terms_order",
    fields: ["due_at"],
    filters: { order_id: orderId },
  })
  const [terms]: { due_at: Date | string }[] = data
  return terms ? new Date(terms.due_at) : null
}

export const prepareOrderInvoiceStep = createStep(
  "prepare-order-invoice",
  async (input: PrepareOrderInvoiceInput, { container }) => {
    const invoices = container.resolve<InvoiceModuleService>(INVOICE_MODULE)
    const [found] = await invoices.listInvoices({ order_id: input.order_id }, { take: 1 })
    const existing: ExistingInvoice | null = found
      ? { id: found.id, file_id: found.file_id, status: found.status, generated_at: new Date(found.generated_at).toISOString() }
      : null

    if ((input.mode === "issue" && existing) || (input.mode === "refresh" && !existing)) {
      return new StepResponse(skipped(input, existing))
    }

    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const { data } = await query.graph({
      entity: "order",
      fields: INVOICE_ORDER_FIELDS,
      filters: { id: input.order_id },
    })
    const [order]: InvoiceOrder[] = data

    if (!order || order.is_draft_order) {
      if (input.mode !== "generate") {
        return new StepResponse(skipped(input, existing))
      }
      throw order
        ? new MedusaError(MedusaError.Types.NOT_ALLOWED, "Draft orders don't get invoices")
        : new MedusaError(MedusaError.Types.NOT_FOUND, `Order with id ${input.order_id} was not found`)
    }

    const settings = await getInvoiceSettings(invoices)
    const display_number = found
      ? found.display_number
      : nextDisplayNumber(await getHighestInvoiceNumber(invoices), settings.next_number)
    const number = found ? found.number : formatInvoiceNumber(settings.number_prefix, display_number)
    const issued_at = (found ? new Date(found.issued_at) : new Date()).toISOString()

    const document = buildInvoiceDocument({
      order,
      company: await buyerCompany(container, order),
      seller: settings,
      number,
      issued_at,
      due_at: await netTermsDueAt(container, order.id),
    })

    return new StepResponse<PreparedOrderInvoice>({
      action: existing ? "replace" : "create",
      order_id: order.id,
      existing,
      display_number,
      number,
      issued_at,
      document,
      logo_file_id: settings.logo_file_id,
    })
  }
)

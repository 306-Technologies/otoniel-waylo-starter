import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { INVOICE_MODULE } from "../../../modules/invoice"
import type InvoiceModuleService from "../../../modules/invoice/service"

export const markInvoiceStaleStep = createStep(
  "mark-invoice-stale",
  async ({ order_id }: { order_id: string }, { container }) => {
    const invoices = container.resolve<InvoiceModuleService>(INVOICE_MODULE)
    const [invoice] = await invoices.listInvoices({ order_id }, { take: 1 })
    if (!invoice || invoice.status === "stale") {
      return new StepResponse({ marked: false }, null)
    }
    await invoices.updateInvoices({ id: invoice.id, status: "stale" })
    return new StepResponse({ marked: true }, invoice.id)
  },
  async (invoiceId, { container }) => {
    if (!invoiceId) {
      return
    }
    await container
      .resolve<InvoiceModuleService>(INVOICE_MODULE)
      .updateInvoices({ id: invoiceId, status: "latest" })
  }
)

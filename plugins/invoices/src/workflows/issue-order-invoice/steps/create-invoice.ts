import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { INVOICE_MODULE } from "../../../modules/invoice"
import type InvoiceModuleService from "../../../modules/invoice/service"

export type CreateInvoiceInput = {
  order_id: string
  display_number: number
  number: string
  file_id: string
  issued_at: string
}

export const createInvoiceStep = createStep(
  "create-invoice",
  async (input: CreateInvoiceInput, { container }) => {
    if (!input.file_id) {
      throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, "The invoice PDF wasn't stored")
    }
    const invoices = container.resolve<InvoiceModuleService>(INVOICE_MODULE)
    const invoice = await invoices.createInvoices({
      ...input,
      status: "latest",
      issued_at: new Date(input.issued_at),
      generated_at: new Date(input.issued_at),
    })
    return new StepResponse(invoice, invoice.id)
  },
  async (invoiceId, { container }) => {
    if (!invoiceId) {
      return
    }
    await container.resolve<InvoiceModuleService>(INVOICE_MODULE).deleteInvoices(invoiceId)
  }
)

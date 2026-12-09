import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { INVOICE_MODULE } from "../../../modules/invoice"
import type InvoiceModuleService from "../../../modules/invoice/service"
import type { ExistingInvoice } from "./prepare-order-invoice"

export type ReplaceInvoiceFileInput = {
  existing: ExistingInvoice | null
  file_id: string
}

export const replaceInvoiceFileStep = createStep(
  "replace-invoice-file",
  async ({ existing, file_id }: ReplaceInvoiceFileInput, { container }) => {
    if (!existing || !file_id) {
      throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, "No invoice to replace")
    }
    const invoices = container.resolve<InvoiceModuleService>(INVOICE_MODULE)
    const invoice = await invoices.updateInvoices({
      id: existing.id,
      file_id,
      status: "latest",
      generated_at: new Date(),
    })
    return new StepResponse(invoice, existing)
  },
  async (previous, { container }) => {
    if (!previous) {
      return
    }
    await container.resolve<InvoiceModuleService>(INVOICE_MODULE).updateInvoices({
      id: previous.id,
      file_id: previous.file_id,
      status: previous.status,
      generated_at: new Date(previous.generated_at),
    })
  }
)

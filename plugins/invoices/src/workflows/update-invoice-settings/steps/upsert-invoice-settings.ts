import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { getInvoiceSettings, type InvoiceSettingsRecord } from "../../../invoices/invoice-settings"
import { INVOICE_MODULE } from "../../../modules/invoice"
import type InvoiceModuleService from "../../../modules/invoice/service"
import type { AdminUpdateInvoiceSettings } from "../../../schemas/invoice-settings"

type Previous = { created_id: string } | { record: InvoiceSettingsRecord & { id: string } }

export const upsertInvoiceSettingsStep = createStep(
  "upsert-invoice-settings",
  async (input: AdminUpdateInvoiceSettings, { container }) => {
    const invoices = container.resolve<InvoiceModuleService>(INVOICE_MODULE)
    const current = await getInvoiceSettings(invoices)

    if (current.id === null) {
      const created = await invoices.createInvoiceSettings(input)
      return new StepResponse<{ id: string }, Previous>({ id: created.id }, { created_id: created.id })
    }

    await invoices.updateInvoiceSettings({ ...input, id: current.id })
    return new StepResponse<{ id: string }, Previous>({ id: current.id }, { record: { ...current, id: current.id } })
  },
  async (previous, { container }) => {
    if (!previous) {
      return
    }
    const invoices = container.resolve<InvoiceModuleService>(INVOICE_MODULE)
    if ("created_id" in previous) {
      await invoices.deleteInvoiceSettings(previous.created_id)
      return
    }
    await invoices.updateInvoiceSettings(previous.record)
  }
)

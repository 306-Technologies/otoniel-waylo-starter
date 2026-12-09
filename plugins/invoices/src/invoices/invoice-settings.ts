import type InvoiceModuleService from "../modules/invoice/service"

export type InvoiceSettingsRecord = {
  id: string | null
  company_name: string | null
  address: string | null
  tax_id: string | null
  email: string | null
  phone: string | null
  logo_file_id: string | null
  number_prefix: string
  next_number: number
  notes: string | null
}

export const DEFAULT_INVOICE_SETTINGS: InvoiceSettingsRecord = {
  id: null,
  company_name: null,
  address: null,
  tax_id: null,
  email: null,
  phone: null,
  logo_file_id: null,
  number_prefix: "INV-",
  next_number: 1,
  notes: null,
}

export async function getInvoiceSettings(invoices: InvoiceModuleService): Promise<InvoiceSettingsRecord> {
  const [settings] = await invoices.listInvoiceSettings({}, { order: { created_at: "ASC" }, take: 1 })
  return settings ?? DEFAULT_INVOICE_SETTINGS
}

export async function getHighestInvoiceNumber(invoices: InvoiceModuleService): Promise<number | null> {
  const [highest] = await invoices.listInvoices(
    {},
    { select: ["display_number"], order: { display_number: "DESC" }, take: 1 }
  )
  return highest?.display_number ?? null
}

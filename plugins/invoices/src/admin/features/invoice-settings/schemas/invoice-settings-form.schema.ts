import { z } from "zod"
import type { InvoiceSettings, InvoiceSettingsUpdate } from "../types"

export const InvoiceSettingsFormSchema = z.object({
  company_name: z.string().trim().max(200),
  address: z.string().trim().max(1000),
  tax_id: z.string().trim().max(100),
  email: z.union([z.literal(""), z.email("Enter a valid email")]),
  phone: z.string().trim().max(50),
  logo_file_id: z.string().nullable(),
  logo_url: z.string().nullable(),
  number_prefix: z
    .string()
    .max(20)
    .regex(/^[A-Za-z0-9/_-]*$/, "Use letters, digits, -, _ and / only"),
  next_number: z.number({ error: "Enter a number" }).int().min(1),
  notes: z.string().trim().max(2000),
})

export type InvoiceSettingsFormValues = z.infer<typeof InvoiceSettingsFormSchema>

export const toFormValues = (settings: InvoiceSettings): InvoiceSettingsFormValues => ({
  company_name: settings.company_name ?? "",
  address: settings.address ?? "",
  tax_id: settings.tax_id ?? "",
  email: settings.email ?? "",
  phone: settings.phone ?? "",
  logo_file_id: settings.logo_file_id,
  logo_url: settings.logo_url,
  number_prefix: settings.number_prefix,
  next_number: settings.next_number,
  notes: settings.notes ?? "",
})

// Empty fields are sent as null so clearing a field clears it. The next number is only
// sent when changed, so saving other fields never races an invoice being issued.
export const toInvoiceSettingsBody = (
  values: InvoiceSettingsFormValues,
  saved: InvoiceSettings
): InvoiceSettingsUpdate => ({
  company_name: values.company_name || null,
  address: values.address || null,
  tax_id: values.tax_id || null,
  email: values.email || null,
  phone: values.phone || null,
  logo_file_id: values.logo_file_id,
  number_prefix: values.number_prefix,
  ...(values.next_number === saved.next_number ? {} : { next_number: values.next_number }),
  notes: values.notes || null,
})

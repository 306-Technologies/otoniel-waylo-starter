import { z } from "@medusajs/framework/zod"
import type { AdminApiComponents } from "@waylo-commerce/types"

const optionalText = (max: number) => z.string().trim().max(max).nullable().optional()

export const AdminUpdateInvoiceSettingsSchema = z.strictObject({
  company_name: optionalText(200),
  address: optionalText(1000),
  tax_id: optionalText(100),
  email: z.email().nullable().optional(),
  phone: optionalText(50),
  logo_file_id: z.string().min(1).nullable().optional(),
  number_prefix: z.string().max(20).regex(/^[A-Za-z0-9/_-]*$/).optional(),
  next_number: z.number().int().min(1).max(999999999).optional(),
  notes: optionalText(2000),
}) satisfies z.ZodType<AdminApiComponents["schemas"]["AdminUpdateInvoiceSettings"]>

export type AdminUpdateInvoiceSettings = z.infer<typeof AdminUpdateInvoiceSettingsSchema>

import { z } from "zod"

export const CompanyFormSchema = z.object({
  name: z.string().trim().min(1, "Enter the company name"),
  email: z.email("Enter a valid email"),
  phone: z.string().trim(),
  tax_id: z.string().trim(),
  currency_code: z.string().min(1, "Choose a currency"),
})

export const CreateCompanyFormSchema = CompanyFormSchema.extend({
  status: z.enum(["pending", "active"]),
})

export type CompanyFormValues = z.infer<typeof CompanyFormSchema>
export type CreateCompanyFormValues = z.infer<typeof CreateCompanyFormSchema>

// Empty optional fields are sent as null, so clearing a field clears it.
export function toCompanyBody(values: CompanyFormValues) {
  return {
    name: values.name,
    email: values.email,
    phone: values.phone || null,
    tax_id: values.tax_id || null,
    currency_code: values.currency_code,
  }
}

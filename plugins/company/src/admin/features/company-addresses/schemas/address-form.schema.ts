import { z } from "zod"

export const AddressFormSchema = z.object({
  type: z.enum(["billing", "shipping"]),
  is_default: z.boolean(),
  first_name: z.string().trim(),
  last_name: z.string().trim(),
  company: z.string().trim(),
  address_1: z.string().trim().min(1, "Enter the street address"),
  address_2: z.string().trim(),
  city: z.string().trim().min(1, "Enter the city"),
  province: z.string().trim(),
  postal_code: z.string().trim(),
  country_code: z
    .string()
    .trim()
    .regex(/^[a-zA-Z]{2}$/, "Use the two-letter country code, for example US"),
  phone: z.string().trim(),
})

export type AddressFormValues = z.infer<typeof AddressFormSchema>

// Empty optional fields are sent as null, so clearing a field clears it.
export function toAddressBody(values: AddressFormValues) {
  const orNull = (value: string) => value || null
  return {
    type: values.type,
    is_default: values.is_default,
    first_name: orNull(values.first_name),
    last_name: orNull(values.last_name),
    company: orNull(values.company),
    address_1: values.address_1,
    address_2: orNull(values.address_2),
    city: values.city,
    province: orNull(values.province),
    postal_code: orNull(values.postal_code),
    country_code: values.country_code.toLowerCase(),
    phone: orNull(values.phone),
  }
}

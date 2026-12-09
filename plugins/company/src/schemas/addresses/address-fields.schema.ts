import { z } from "@medusajs/framework/zod"

// The native customer address fields, all optional.
export const AddressFieldsShape = {
  first_name: z.string().nullish(),
  last_name: z.string().nullish(),
  company: z.string().nullish(),
  address_1: z.string().nullish(),
  address_2: z.string().nullish(),
  city: z.string().nullish(),
  province: z.string().nullish(),
  postal_code: z.string().nullish(),
  country_code: z.string().length(2).toLowerCase().nullish(),
  phone: z.string().nullish(),
  metadata: z.record(z.string(), z.unknown()).nullish(),
}

export const CompanyAddressTypeSchema = z.enum(["billing", "shipping"])

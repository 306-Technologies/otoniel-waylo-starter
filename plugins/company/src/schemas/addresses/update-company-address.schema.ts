import { z } from "@medusajs/framework/zod"
import type { AdminApiComponents } from "@waylo-commerce/types"
import {
  AddressFieldsShape,
  CompanyAddressTypeSchema,
} from "./address-fields.schema"

export const UpdateCompanyAddressSchema = z
  .strictObject({
    ...AddressFieldsShape,
    type: CompanyAddressTypeSchema.optional(),
    is_default: z.boolean().optional(),
  })
  .refine((body) => Object.keys(body).length > 0, {
    message: "Send at least one field to update",
  }) satisfies z.ZodType<AdminApiComponents["schemas"]["UpdateCompanyAddress"]>

export type UpdateCompanyAddress = z.infer<typeof UpdateCompanyAddressSchema>

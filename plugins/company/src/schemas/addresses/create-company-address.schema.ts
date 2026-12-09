import { z } from "@medusajs/framework/zod"
import type { AdminApiComponents } from "@waylo-commerce/types"
import {
  AddressFieldsShape,
  CompanyAddressTypeSchema,
} from "./address-fields.schema"

export const CreateCompanyAddressSchema = z.strictObject({
  ...AddressFieldsShape,
  type: CompanyAddressTypeSchema,
  is_default: z.boolean().default(false),
}) satisfies z.ZodType<AdminApiComponents["schemas"]["CreateCompanyAddress"]>

export type CreateCompanyAddress = z.infer<typeof CreateCompanyAddressSchema>

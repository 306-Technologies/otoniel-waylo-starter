import { createFindParams } from "@medusajs/medusa/api/utils/validators"
import type { z } from "@medusajs/framework/zod"
import { CompanyAddressTypeSchema } from "./address-fields.schema"

export const ListCompanyAddressesQuerySchema = createFindParams({
  limit: 20,
  order: "created_at",
}).extend({ type: CompanyAddressTypeSchema.optional() })

export type ListCompanyAddressesQuery = z.infer<
  typeof ListCompanyAddressesQuerySchema
>

import {
  defineMiddlewares,
  validateAndTransformBody,
  validateAndTransformQuery,
} from "@medusajs/framework/http"
import {
  AdminCreateTaxRuleSchema,
  AdminListTaxRulesQuerySchema,
  AdminUpdateTaxRuleSchema,
} from "../schemas/tax-rules"
import { AdminListTaxRuleProductsQuerySchema, AdminUpsertVariantMeasureSchema } from "../schemas/variant-measures"

export default defineMiddlewares({
  routes: [
    {
      matcher: "/admin/tax-rules",
      method: ["GET"],
      middlewares: [
        validateAndTransformQuery(AdminListTaxRulesQuerySchema, {
          defaults: ["id"],
          allowed: ["id"],
          isList: true,
        }),
      ],
    },
    {
      matcher: "/admin/tax-rules",
      method: ["POST"],
      middlewares: [validateAndTransformBody(AdminCreateTaxRuleSchema)],
    },
    {
      matcher: "/admin/tax-rules/:id",
      method: ["POST"],
      middlewares: [validateAndTransformBody(AdminUpdateTaxRuleSchema)],
    },
    {
      matcher: "/admin/tax-rule-products",
      method: ["GET"],
      middlewares: [validateAndTransformQuery(AdminListTaxRuleProductsQuerySchema, {})],
    },
    {
      matcher: "/admin/product-variants/:id/net-content",
      method: ["POST"],
      middlewares: [validateAndTransformBody(AdminUpsertVariantMeasureSchema)],
    },
  ],
})

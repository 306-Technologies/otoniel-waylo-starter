import {
  defineMiddlewares,
  validateAndTransformBody,
  validateAndTransformQuery,
} from "@medusajs/framework/http"
import { AdminSetPriceTiersSchema, StoreListPriceTiersQuerySchema } from "../schemas/price-tiers"
import { AdminUpsertQuantityRuleSchema, StoreListQuantityRulesQuerySchema } from "../schemas/quantity-rules"
import { gateCart, gateCatalog, refuseWhenCatalogOnly } from "./middlewares/gate-catalog"

const catalogMatchers = [
  "/store/products*",
  "/store/product-variants*",
  "/store/product-categories*",
  "/store/collections*",
  "/store/product-tags*",
  "/store/product-types*",
  "/store/product-options*",
  "/store/product-attributes*",
  "/store/search",
  "/store/quantity-rules",
]

export default defineMiddlewares({
  routes: [
    ...catalogMatchers.map((matcher) => ({ matcher, middlewares: [gateCatalog] })),
    { matcher: "/store/carts*", middlewares: [gateCart] },
    { matcher: "/store/quick-order*", middlewares: [gateCart] },
    { matcher: "/store/saved-carts*", middlewares: [gateCart] },
    { matcher: "/store/orders/:id/reorder", middlewares: [gateCart] },
    { matcher: "/store/quotes*", middlewares: [refuseWhenCatalogOnly] },
    { matcher: "/store/payment-collections*", middlewares: [refuseWhenCatalogOnly] },
    {
      matcher: "/admin/product-variants/:id/quantity-rule",
      method: ["POST"],
      middlewares: [validateAndTransformBody(AdminUpsertQuantityRuleSchema)],
    },
    {
      matcher: "/admin/products/:id/quantity-rule",
      method: ["POST"],
      middlewares: [validateAndTransformBody(AdminUpsertQuantityRuleSchema)],
    },
    {
      matcher: "/admin/product-variants/:id/price-tiers",
      method: ["POST"],
      middlewares: [validateAndTransformBody(AdminSetPriceTiersSchema)],
    },
    {
      matcher: "/store/products/:id/price-tiers",
      method: ["GET"],
      middlewares: [validateAndTransformQuery(StoreListPriceTiersQuerySchema, {})],
    },
    {
      matcher: "/store/quantity-rules",
      method: ["GET"],
      middlewares: [validateAndTransformQuery(StoreListQuantityRulesQuerySchema, {})],
    },
  ],
})

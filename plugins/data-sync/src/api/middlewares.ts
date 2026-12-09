import { defineMiddlewares, validateAndTransformBody } from "@medusajs/framework/http"
import {
  SyncCustomerGroupsSchema,
  SyncInventoryLevelsSchema,
  SyncPricesSchema,
  SyncProductsSchema,
} from "../schemas/data-sync"

export default defineMiddlewares({
  routes: [
    {
      matcher: "/admin/data-sync/products",
      method: ["POST"],
      middlewares: [validateAndTransformBody(SyncProductsSchema)],
    },
    {
      matcher: "/admin/data-sync/prices",
      method: ["POST"],
      middlewares: [validateAndTransformBody(SyncPricesSchema)],
    },
    {
      matcher: "/admin/data-sync/customer-groups",
      method: ["POST"],
      middlewares: [validateAndTransformBody(SyncCustomerGroupsSchema)],
    },
    {
      matcher: "/admin/data-sync/inventory-levels",
      method: ["POST"],
      middlewares: [validateAndTransformBody(SyncInventoryLevelsSchema)],
    },
  ],
})

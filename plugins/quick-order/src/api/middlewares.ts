import { authenticate, defineMiddlewares, validateAndTransformBody } from "@medusajs/framework/http"
import { BulkAddLineItemsSchema, LookupCsvSchema, LookupSkusSchema, ReorderSchema } from "../schemas/quick-order"

const customer = authenticate("customer", ["session", "bearer"])

export default defineMiddlewares({
  routes: [
    {
      matcher: "/store/carts/:id/line-items/bulk",
      method: ["POST"],
      middlewares: [customer, validateAndTransformBody(BulkAddLineItemsSchema)],
    },
    {
      matcher: "/store/quick-order/lookup",
      method: ["POST"],
      middlewares: [customer, validateAndTransformBody(LookupSkusSchema)],
    },
    {
      matcher: "/store/quick-order/csv",
      method: ["POST"],
      // JSON escaping can grow a 1 MB file, so the body limit has headroom; the schema caps the CSV itself.
      bodyParser: { sizeLimit: "2mb" },
      middlewares: [customer, validateAndTransformBody(LookupCsvSchema)],
    },
    {
      matcher: "/store/orders/:id/reorder",
      method: ["POST"],
      middlewares: [customer, validateAndTransformBody(ReorderSchema)],
    },
  ],
})

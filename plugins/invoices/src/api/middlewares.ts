import { authenticate, defineMiddlewares, validateAndTransformBody } from "@medusajs/framework/http"
import { AdminUpdateInvoiceSettingsSchema } from "../schemas/invoice-settings"

export default defineMiddlewares({
  routes: [
    {
      matcher: "/admin/invoice-settings",
      method: ["POST"],
      middlewares: [validateAndTransformBody(AdminUpdateInvoiceSettingsSchema)],
    },
    {
      matcher: "/store/orders/:id/invoice",
      method: ["GET"],
      middlewares: [authenticate("customer", ["session", "bearer"])],
    },
    {
      matcher: "/store/orders/:id/invoice/pdf",
      method: ["GET"],
      middlewares: [authenticate("customer", ["session", "bearer"])],
    },
  ],
})

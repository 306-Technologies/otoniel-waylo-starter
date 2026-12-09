import {
  defineMiddlewares,
  validateAndTransformBody,
} from "@medusajs/framework/http"
import { AdminUpdateB2BSettingsSchema } from "../schemas/b2b-settings"

export default defineMiddlewares({
  routes: [
    {
      matcher: "/admin/b2b-settings",
      method: "POST",
      middlewares: [validateAndTransformBody(AdminUpdateB2BSettingsSchema)],
    },
  ],
})

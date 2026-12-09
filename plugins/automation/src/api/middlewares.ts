import {
  defineMiddlewares,
  validateAndTransformBody,
  validateAndTransformQuery,
} from "@medusajs/framework/http"
import {
  CreateAutomationSchema,
  ListAutomationDeliveriesQuerySchema,
  ListAutomationsQuerySchema,
  UpdateAutomationSchema,
} from "../schemas/automation"
import { automationFields } from "./projections/automation"

// Access (settings_automations) is enforced by the access-control guard on
// every /admin route.
export default defineMiddlewares({
  routes: [
    {
      matcher: "/admin/automations",
      method: "GET",
      middlewares: [
        validateAndTransformQuery(ListAutomationsQuerySchema, {
          defaults: automationFields,
          allowed: automationFields,
          isList: true,
        }),
      ],
    },
    {
      matcher: "/admin/automations",
      method: "POST",
      middlewares: [validateAndTransformBody(CreateAutomationSchema)],
    },
    {
      matcher: "/admin/automations/:id",
      method: "POST",
      middlewares: [validateAndTransformBody(UpdateAutomationSchema)],
    },
    {
      matcher: "/admin/automations/:id/deliveries",
      method: "GET",
      middlewares: [
        validateAndTransformQuery(ListAutomationDeliveriesQuerySchema, {
          defaults: ["id"],
          allowed: ["id"],
          isList: true,
        }),
      ],
    },
  ],
})

import {
  authenticate,
  defineMiddlewares,
  validateAndTransformBody,
  validateAndTransformQuery,
} from "@medusajs/framework/http"
import {
  AdminListApprovalRequestsQuerySchema,
  DecideApprovalRequestSchema,
  ListApprovalRequestsQuerySchema,
  RequestCartApprovalSchema,
} from "../schemas/approvals"
import { loadApprovalMembership } from "./middlewares/load-approval-membership"
import { refuseLockedCartChange } from "./middlewares/refuse-locked-cart-change"
import { approvalRequestFields } from "./projections/approval-request"

const customer = authenticate("customer", ["session", "bearer"])

export default defineMiddlewares({
  routes: [
    {
      matcher: "/store/carts/:id/line-items/:line_id",
      method: "DELETE",
      middlewares: [refuseLockedCartChange],
    },
    {
      matcher: "/store/carts/:id/b2b-status",
      method: "GET",
      middlewares: [customer],
    },
    {
      matcher: "/store/carts/:id/approval-requests",
      method: "POST",
      middlewares: [customer, validateAndTransformBody(RequestCartApprovalSchema)],
    },
    {
      matcher: "/store/approval-requests*",
      middlewares: [customer, loadApprovalMembership],
    },
    {
      matcher: "/store/approval-requests",
      method: "GET",
      middlewares: [
        validateAndTransformQuery(ListApprovalRequestsQuerySchema, {
          defaults: approvalRequestFields,
          allowed: approvalRequestFields,
          isList: true,
        }),
      ],
    },
    {
      matcher: "/store/approval-requests/:id/decisions",
      method: "POST",
      middlewares: [validateAndTransformBody(DecideApprovalRequestSchema)],
    },
    {
      matcher: "/admin/approval-requests",
      method: "GET",
      middlewares: [
        validateAndTransformQuery(AdminListApprovalRequestsQuerySchema, {
          defaults: approvalRequestFields,
          allowed: approvalRequestFields,
          isList: true,
        }),
      ],
    },
  ],
})

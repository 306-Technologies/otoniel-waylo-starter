import {
  defineMiddlewares,
  validateAndTransformBody,
  validateAndTransformQuery,
} from "@medusajs/framework/http"
import {
  CreateAccessRoleSchema,
  ListAccessRolesQuerySchema,
  ListAccessUsersQuerySchema,
  SetUserAccessRolesSchema,
  UpdateAccessRoleSchema,
} from "../schemas/access-control"
import { enforceAdminAccess } from "./middlewares/enforce-admin-access"
import { refuseDeletingLastSuperAdmin } from "./middlewares/refuse-deleting-last-super-admin"
import { accessRoleFields } from "./projections/access-role"
import { accessUserFields } from "./projections/access-user"

export default defineMiddlewares({
  routes: [
    // Every admin route, native or from any plugin, passes the role check.
    {
      matcher: "/admin/*",
      middlewares: [enforceAdminAccess],
    },
    {
      matcher: "/admin/users/:id",
      method: "DELETE",
      middlewares: [refuseDeletingLastSuperAdmin],
    },
    {
      matcher: "/admin/access-control/roles",
      method: "GET",
      middlewares: [
        validateAndTransformQuery(ListAccessRolesQuerySchema, {
          defaults: accessRoleFields,
          allowed: accessRoleFields,
          isList: true,
        }),
      ],
    },
    {
      matcher: "/admin/access-control/roles",
      method: "POST",
      middlewares: [validateAndTransformBody(CreateAccessRoleSchema)],
    },
    {
      matcher: "/admin/access-control/roles/:id",
      method: "POST",
      middlewares: [validateAndTransformBody(UpdateAccessRoleSchema)],
    },
    {
      matcher: "/admin/access-control/users",
      method: "GET",
      middlewares: [
        validateAndTransformQuery(ListAccessUsersQuerySchema, {
          defaults: accessUserFields,
          allowed: accessUserFields,
          isList: true,
        }),
      ],
    },
    {
      matcher: "/admin/access-control/users/:id/roles",
      method: "POST",
      middlewares: [validateAndTransformBody(SetUserAccessRolesSchema)],
    },
  ],
})

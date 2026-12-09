import {
  defineMiddlewares,
  validateAndTransformQuery,
} from "@medusajs/framework/http"
import { ListCmsSyncItemsQuerySchema } from "../schemas/cms-sync"

// Access (settings_cms_sync) is enforced by the access-control guard on every /admin route.
export default defineMiddlewares({
  routes: [
    {
      matcher: "/admin/cms-sync/items",
      method: "GET",
      middlewares: [
        validateAndTransformQuery(ListCmsSyncItemsQuerySchema, {
          defaults: ["id"],
          allowed: ["id"],
          isList: true,
        }),
      ],
    },
  ],
})

import { authenticate, defineMiddlewares, validateAndTransformBody } from "@medusajs/framework/http"
import {
  AddSavedCartItemsSchema,
  CopySavedCartSchema,
  CreateSavedCartSchema,
  UpdateSavedCartSchema,
} from "../schemas/saved-carts"

export default defineMiddlewares({
  routes: [
    {
      matcher: "/store/saved-carts*",
      middlewares: [authenticate("customer", ["session", "bearer"])],
    },
    {
      matcher: "/store/saved-carts",
      method: ["POST"],
      middlewares: [validateAndTransformBody(CreateSavedCartSchema)],
    },
    {
      matcher: "/store/saved-carts/:id",
      method: ["POST"],
      middlewares: [validateAndTransformBody(UpdateSavedCartSchema)],
    },
    {
      matcher: "/store/saved-carts/:id/line-items",
      method: ["POST"],
      middlewares: [validateAndTransformBody(AddSavedCartItemsSchema)],
    },
    {
      matcher: "/store/saved-carts/:id/copy",
      method: ["POST"],
      middlewares: [validateAndTransformBody(CopySavedCartSchema)],
    },
  ],
})

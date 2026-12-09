import {
  defineMiddlewares,
  validateAndTransformBody,
  validateAndTransformQuery,
} from "@medusajs/framework/http"
import {
  AdminCreateProductAttributeOptionSchema,
  AdminCreateProductAttributeSchema,
  AdminListProductAttributesQuerySchema,
  AdminSetProductAttributeValuesSchema,
  AdminUpdateProductAttributeOptionSchema,
  AdminUpdateProductAttributeSchema,
  StoreListProductAttributesQuerySchema,
} from "../schemas/product-attributes"
import { productAttributeFields } from "./projections/product-attribute"

export default defineMiddlewares({
  routes: [
    {
      matcher: "/admin/product-attributes",
      method: ["GET"],
      middlewares: [
        validateAndTransformQuery(AdminListProductAttributesQuerySchema, {
          defaults: productAttributeFields,
          allowed: productAttributeFields,
          isList: true,
        }),
      ],
    },
    {
      matcher: "/admin/product-attributes",
      method: ["POST"],
      middlewares: [validateAndTransformBody(AdminCreateProductAttributeSchema)],
    },
    {
      matcher: "/admin/product-attributes/:id",
      method: ["POST"],
      middlewares: [validateAndTransformBody(AdminUpdateProductAttributeSchema)],
    },
    {
      matcher: "/admin/product-attributes/:id/options",
      method: ["POST"],
      middlewares: [validateAndTransformBody(AdminCreateProductAttributeOptionSchema)],
    },
    {
      matcher: "/admin/product-attributes/:id/options/:option_id",
      method: ["POST"],
      middlewares: [validateAndTransformBody(AdminUpdateProductAttributeOptionSchema)],
    },
    {
      matcher: "/admin/products/:id/attribute-values",
      method: ["POST"],
      middlewares: [validateAndTransformBody(AdminSetProductAttributeValuesSchema)],
    },
    {
      matcher: "/store/product-attributes",
      method: ["GET"],
      middlewares: [
        validateAndTransformQuery(StoreListProductAttributesQuerySchema, {
          defaults: ["handle"],
          allowed: ["handle"],
          isList: true,
        }),
      ],
    },
  ],
})

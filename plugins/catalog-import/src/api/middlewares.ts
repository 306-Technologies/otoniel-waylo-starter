import { defineMiddlewares, validateAndTransformBody, validateAndTransformQuery } from "@medusajs/framework/http"
import {
  CreateImportSchema,
  ListImportProductsQuerySchema,
  ListImportsQuerySchema,
  RemoveImportProductsSchema,
  UpdateImportMappingSchema,
} from "../schemas/import"
import { uploadCatalogFile } from "./middlewares/upload-catalog-file"

// Access (import) is enforced by the access-control guard on every /admin route.
export default defineMiddlewares({
  routes: [
    {
      matcher: "/admin/imports",
      method: "GET",
      middlewares: [
        validateAndTransformQuery(ListImportsQuerySchema, { defaults: ["id"], allowed: ["id"], isList: true }),
      ],
    },
    {
      matcher: "/admin/imports",
      method: "POST",
      bodyParser: false,
      middlewares: [uploadCatalogFile, validateAndTransformBody(CreateImportSchema)],
    },
    {
      matcher: "/admin/imports/:id/mapping",
      method: "POST",
      middlewares: [validateAndTransformBody(UpdateImportMappingSchema)],
    },
    {
      matcher: "/admin/imports/:id/products/remove",
      method: "POST",
      middlewares: [validateAndTransformBody(RemoveImportProductsSchema)],
    },
    {
      matcher: "/admin/imports/:id/products",
      method: "GET",
      middlewares: [
        validateAndTransformQuery(ListImportProductsQuerySchema, {
          defaults: ["id"],
          allowed: ["id"],
          isList: true,
        }),
      ],
    },
  ],
})

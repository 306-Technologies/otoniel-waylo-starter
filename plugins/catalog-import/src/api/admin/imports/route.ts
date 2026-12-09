import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import type { Import } from "@waylo-commerce/types"
import type { CreateImport, ListImportsQuery } from "../../../schemas/import"
import { createImportWorkflow } from "../../../workflows/create-import"
import { listImports, retrieveImport } from "../../projections/import"

export async function GET(
  req: AuthenticatedMedusaRequest<unknown, ListImportsQuery>,
  res: MedusaResponse<{ imports: Import[]; count: number; limit: number; offset: number }>,
) {
  const { skip = 0, take } = req.queryConfig.pagination
  const platform = req.validatedQuery.platform
  const { imports, count } = await listImports(
    req.scope,
    { platform: platform === undefined ? undefined : [platform].flat() },
    { skip, take },
  )
  res.status(200).json({ imports, count, limit: take ?? imports.length, offset: skip })
}

export async function POST(
  req: AuthenticatedMedusaRequest<CreateImport>,
  res: MedusaResponse<{ import: Import }>,
) {
  if (!req.file) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "Attach the export as the file field")
  }
  const body = req.validatedBody
  const { result } = await createImportWorkflow(req.scope).run({
    input: {
      platform: body.platform,
      filename: req.file.originalname,
      content: req.file.buffer.toString("base64"),
      currency_code: body.currency_code,
      sales_channel_id: body.sales_channel_id,
      stock_location_id: body.stock_location_id ?? null,
      image_base_url: body.image_base_url ?? null,
      mapping: body.mapping,
    },
  })
  res.status(201).json({ import: await retrieveImport(req.scope, result.id) })
}

import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { ImportFormat } from "@waylo-commerce/types"
import { FORMATS } from "../../../../import/formats"

export async function GET(_req: AuthenticatedMedusaRequest, res: MedusaResponse<{ formats: ImportFormat[] }>) {
  res.status(200).json({
    formats: Object.values(FORMATS).map(({ platform, label, fields }) => ({
      platform,
      label,
      fields: fields.map(({ matches: _matches, ...field }) => field),
    })),
  })
}

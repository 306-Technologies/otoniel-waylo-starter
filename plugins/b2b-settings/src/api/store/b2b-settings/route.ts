import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { StoreB2BSettings } from "@waylo-commerce/types"
import { getB2BSettings } from "../../../settings/get-b2b-settings"

export async function GET(
  req: MedusaRequest,
  res: MedusaResponse<{ settings: StoreB2BSettings }>
) {
  const settings = await getB2BSettings(req.scope)

  res.status(200).json({
    settings: {
      "catalog.visibility": settings["catalog.visibility"],
      "catalog.mode": settings["catalog.mode"],
      "quote.enabled": settings["quote.enabled"],
    },
  })
}

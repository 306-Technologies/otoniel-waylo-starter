import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { TEMPLATE_CSV } from "../../../../import/template"

export async function GET(_req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  res.setHeader("Content-Type", "text/csv; charset=utf-8")
  res.setHeader("Content-Disposition", 'attachment; filename="waylo-commerce-products.csv"')
  res.status(200).send(TEMPLATE_CSV)
}

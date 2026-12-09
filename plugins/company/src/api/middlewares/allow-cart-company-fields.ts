import type {
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"

// Anyone holding a cart id can read the cart, so only the company's id and
// name are exposed, never its contact or tax details.
export const CART_COMPANY_FIELDS = ["company.id", "company.name"]

export function allowCartCompanyFields(
  req: MedusaRequest,
  _res: MedusaResponse,
  next: MedusaNextFunction,
) {
  req.allowed = [...(req.allowed ?? []), ...CART_COMPANY_FIELDS]
  next()
}

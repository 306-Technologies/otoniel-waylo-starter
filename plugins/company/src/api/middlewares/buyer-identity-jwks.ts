import type {
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { requireBuyerIdentityConfig } from "../../buyer-identity/config"
import { buyerIdentityJwks } from "../../buyer-identity/token"

// Served from middleware: route files can't live in a .well-known folder,
// which the build skips.
export function buyerIdentityJwksHandler(
  _req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction,
) {
  try {
    const jwks = buyerIdentityJwks(requireBuyerIdentityConfig())
    res.setHeader("Access-Control-Allow-Origin", "*")
    res.setHeader("Cache-Control", "public, max-age=300")
    res.status(200).json(jwks)
  } catch (error) {
    next(error)
  }
}

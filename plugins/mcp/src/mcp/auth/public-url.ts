import type { MedusaRequest } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { publicBaseUrl } from "./oauth"

// In production the issuer never comes from the Host header, which a cache or
// a misrouted request could poison.
export function requestBaseUrl(req: MedusaRequest): string {
  const configured = process.env.MCP_PUBLIC_URL || undefined
  if (!configured && process.env.NODE_ENV === "production") {
    throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, "MCP_PUBLIC_URL must be set in production")
  }
  return publicBaseUrl(configured, { protocol: req.protocol, host: req.get("host") })
}

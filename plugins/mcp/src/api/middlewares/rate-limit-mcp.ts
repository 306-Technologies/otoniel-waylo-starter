import type { MedusaNextFunction, MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { getMcpState } from "../../mcp/auth/actor"
import { RATE_LIMITS, rateWindow } from "../../mcp/auth/rate-limit"
import { MCP_AUTH_MODULE } from "../../modules/mcp-auth"
import type McpAuthModuleService from "../../modules/mcp-auth/service"

const REGISTRATIONS_PER_MINUTE = 20

async function overLimit(req: MedusaRequest, key: string, limit: number): Promise<number | undefined> {
  const window = rateWindow(Date.now())
  try {
    const service = req.scope.resolve<McpAuthModuleService>(MCP_AUTH_MODULE)
    return (await service.countCall(key, window.start)) > limit ? window.retryAfterSeconds : undefined
  } catch (error) {
    // A counting failure shouldn't take MCP down; the routes' own checks still apply.
    req.scope
      .resolve(ContainerRegistrationKeys.LOGGER)
      .error("[mcp:rate-limit] Couldn't count a call", error instanceof Error ? error : undefined)
    return undefined
  }
}

// Per person (or API key), per endpoint, in one-minute windows.
export async function rateLimitMcp(req: MedusaRequest, res: MedusaResponse, next: MedusaNextFunction) {
  const state = getMcpState(req)
  if (!state) {
    return next()
  }
  // One JSON-RPC message per request (batching left MCP in 2025-06-18), so a
  // batch can't multiply the limit.
  if (Array.isArray(req.body)) {
    return res.status(400).json({
      jsonrpc: "2.0",
      error: { code: -32600, message: "Batched requests aren't supported. Send one message per request." },
      id: null,
    })
  }

  const key = `${state.endpoint}:${state.actor.type}:${state.actor.id}`
  const retryAfter = await overLimit(req, key, RATE_LIMITS[state.endpoint])
  if (retryAfter !== undefined) {
    res.setHeader("Retry-After", String(retryAfter))
    return res.status(429).json({
      jsonrpc: "2.0",
      error: { code: -32000, message: `Too many MCP calls. Try again in ${retryAfter} seconds.` },
      id: null,
    })
  }
  next()
}

// Registration is open (RFC 7591), so it is limited per address.
export async function rateLimitRegistration(req: MedusaRequest, res: MedusaResponse, next: MedusaNextFunction) {
  const retryAfter = await overLimit(req, `register:${req.ip ?? "unknown"}`, REGISTRATIONS_PER_MINUTE)
  if (retryAfter !== undefined) {
    res.setHeader("Retry-After", String(retryAfter))
    return res.status(429).json({ error: "too_many_requests", error_description: "Too many registrations" })
  }
  next()
}

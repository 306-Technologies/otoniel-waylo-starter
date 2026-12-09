import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { findClient } from "../../../mcp/auth/clients"
import {
  ACCESS_TOKEN_TTL_SECONDS,
  endpointForResource,
  MCP_SCOPE,
  REFRESH_TOKEN_TTL_SECONDS,
} from "../../../mcp/auth/oauth"
import { generateSecret, hashSecret, isSecret } from "../../../mcp/auth/secrets"
import type { ExchangeMcpToken } from "../../../schemas/mcp-oauth"
import {
  exchangeMcpAuthorizationCodeWorkflow,
  refreshMcpTokenWorkflow,
} from "../../../workflows"

function oauthError(res: MedusaResponse, status: number, error: string, description: string) {
  res.status(status).json({ error, error_description: description })
}

function newTokens() {
  const now = Date.now()
  const access = generateSecret("access")
  const refresh = generateSecret("refresh")
  return {
    access,
    refresh,
    hashes: {
      access_token_hash: hashSecret(access),
      access_expires_at: new Date(now + ACCESS_TOKEN_TTL_SECONDS * 1000),
      refresh_expires_at: new Date(now + REFRESH_TOKEN_TTL_SECONDS * 1000),
    },
  }
}

const tokenResponse = (access: string, refresh: string) => ({
  access_token: access,
  token_type: "Bearer",
  expires_in: ACCESS_TOKEN_TTL_SECONDS,
  refresh_token: refresh,
  scope: MCP_SCOPE,
})

export async function POST(req: MedusaRequest<ExchangeMcpToken>, res: MedusaResponse) {
  res.setHeader("Cache-Control", "no-store")
  res.setHeader("Pragma", "no-cache")
  const body = req.validatedBody

  if (!(await findClient(req.scope, body.client_id))) {
    return oauthError(res, 401, "invalid_client", "Unknown client_id")
  }
  const endpoint = body.resource ? endpointForResource(body.resource) : undefined
  if (body.resource && !endpoint) {
    return oauthError(res, 400, "invalid_target", "resource must be this store's /mcp/admin or /mcp/store")
  }

  const tokens = newTokens()
  if (body.grant_type === "authorization_code") {
    if (!isSecret("code", body.code)) {
      return oauthError(res, 400, "invalid_grant", "The code is invalid, expired or already used")
    }
    const { result } = await exchangeMcpAuthorizationCodeWorkflow(req.scope).run({
      input: {
        client_id: body.client_id,
        code_hash: hashSecret(body.code),
        code_verifier: body.code_verifier,
        redirect_uri: body.redirect_uri,
        endpoint,
        ...tokens.hashes,
        refresh_token_hash: hashSecret(tokens.refresh),
      },
    })
    return result.valid
      ? res.status(200).json(tokenResponse(tokens.access, tokens.refresh))
      : oauthError(res, 400, "invalid_grant", "The code is invalid, expired or already used, or the code_verifier or redirect_uri doesn't match")
  }

  if (!isSecret("refresh", body.refresh_token)) {
    return oauthError(res, 400, "invalid_grant", "The refresh token is invalid or expired")
  }
  const { result } = await refreshMcpTokenWorkflow(req.scope).run({
    input: {
      client_id: body.client_id,
      refresh_token_hash: hashSecret(body.refresh_token),
      endpoint,
      ...tokens.hashes,
      new_refresh_token_hash: hashSecret(tokens.refresh),
    },
  })
  if (result.status === "valid") {
    return res.status(200).json(tokenResponse(tokens.access, tokens.refresh))
  }
  return oauthError(
    res,
    400,
    "invalid_grant",
    result.status === "reused"
      ? "The refresh token was already used, so the connection was revoked. Sign in again."
      : "The refresh token is invalid or expired"
  )
}

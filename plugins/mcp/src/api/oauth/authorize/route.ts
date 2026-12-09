import type { AuthenticatedMedusaRequest, MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { findClient, hasRedirectUri, redirectWith } from "../../../mcp/auth/clients"
import { consentPage, errorPage, pageHeaders } from "../../../mcp/auth/consent-page"
import {
  AUTHORIZATION_CODE_TTL_SECONDS,
  ENDPOINT_ACTOR,
  endpointForResource,
} from "../../../mcp/auth/oauth"
import { requestBaseUrl } from "../../../mcp/auth/public-url"
import { generateSecret, hashSecret } from "../../../mcp/auth/secrets"
import { staffMcpAccess } from "../../../mcp/auth/staff-access"
import { resolveBaseUrl } from "../../../mcp/call-api"
import { type AuthorizeMcpClient, McpAuthorizationRequestSchema } from "../../../schemas/mcp-oauth"
import { authorizeMcpClientWorkflow } from "../../../workflows"

const firstValue = (value: unknown) => (Array.isArray(value) ? value[0] : value)

function sendPage(res: MedusaResponse, status: number, page: { html: string; nonce: string }) {
  for (const [name, value] of Object.entries(pageHeaders(page.nonce))) {
    res.setHeader(name, value)
  }
  res.status(status).send(page.html)
}

// The consent page. Errors are shown here, never sent to the redirect URI
// before the person acts, so the store can't be used as an open redirector
// (RFC 9700 4.11.2).
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const query = Object.fromEntries(
    Object.entries(req.query).map(([key, value]) => [key, firstValue(value)])
  )
  const clientId = typeof query.client_id === "string" ? query.client_id : ""
  const redirectUri = typeof query.redirect_uri === "string" ? query.redirect_uri : ""
  const client = clientId ? await findClient(req.scope, clientId) : undefined
  if (!client || !hasRedirectUri(client, redirectUri)) {
    return sendPage(res, 400, errorPage("The client isn't registered, or it asked to return somewhere it didn't register."))
  }

  const parsed = McpAuthorizationRequestSchema.safeParse(query)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    return sendPage(
      res,
      400,
      errorPage(`The client sent an invalid request${issue ? ` (${issue.path.join(".")}: ${issue.message})` : ""}.`)
    )
  }

  const endpoint = endpointForResource(parsed.data.resource)
  if (!endpoint) {
    return sendPage(res, 400, errorPage("The client asked for something other than this store's /mcp/admin or /mcp/store."))
  }

  sendPage(res, 200, consentPage({ clientName: client.client_name, endpoint, request: parsed.data }))
}

// Called by the consent page: deny, or approve with the token the person just
// signed in with. Answers with where the browser goes next.
export async function POST(
  req: AuthenticatedMedusaRequest<AuthorizeMcpClient>,
  res: MedusaResponse<{ redirect_to: string }>
) {
  const body = req.validatedBody
  const client = await findClient(req.scope, body.client_id)
  if (!client || !hasRedirectUri(client, body.redirect_uri)) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "The client or its redirect URI isn't registered.")
  }
  const endpoint = endpointForResource(body.resource)
  if (!endpoint) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "resource must be this store's /mcp/admin or /mcp/store")
  }
  const iss = requestBaseUrl(req)

  if (body.decision === "deny") {
    return res.status(200).json({
      redirect_to: redirectWith(body.redirect_uri, { error: "access_denied", state: body.state, iss }),
    })
  }

  const actor = req.auth_context
  if (!actor?.actor_id || actor.actor_type !== ENDPOINT_ACTOR[endpoint]) {
    throw new MedusaError(
      MedusaError.Types.UNAUTHORIZED,
      endpoint === "admin" ? "Sign in with a staff account." : "Sign in with a customer account."
    )
  }
  if (endpoint === "admin") {
    const access = await staffMcpAccess(
      resolveBaseUrl(process.env.MCP_BACKEND_URL || undefined, req.socket.localPort),
      req.headers.authorization ?? ""
    )
    if (!access.view) {
      throw new MedusaError(
        MedusaError.Types.FORBIDDEN,
        "Your role doesn't include MCP connections. A Super Admin can grant it under Settings > Access control."
      )
    }
  }

  const code = generateSecret("code")
  await authorizeMcpClientWorkflow(req.scope).run({
    input: {
      client_id: client.id,
      actor_type: ENDPOINT_ACTOR[endpoint],
      actor_id: actor.actor_id,
      auth_identity_id: actor.auth_identity_id,
      endpoint,
      code_hash: hashSecret(code),
      code_challenge: body.code_challenge,
      redirect_uri: body.redirect_uri,
      expires_at: new Date(Date.now() + AUTHORIZATION_CODE_TTL_SECONDS * 1000),
    },
  })

  res.status(200).json({
    redirect_to: redirectWith(body.redirect_uri, { code, state: body.state, iss }),
  })
}

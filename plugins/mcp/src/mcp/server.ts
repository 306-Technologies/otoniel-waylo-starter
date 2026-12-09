import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js"
import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { z } from "@medusajs/framework/zod"
import { getB2BSettings } from "@waylo-commerce/b2b-settings/settings"
import type { McpEndpoint } from "../modules/mcp-auth/types"
import {
  consumeMcpConfirmationWorkflow,
  createMcpConfirmationWorkflow,
  recordMcpAuditEntryWorkflow,
} from "../workflows"
import type { McpActor } from "./auth/actor"
import { mintActorJwt } from "./auth/mint-jwt"
import { staffMcpAccess } from "./auth/staff-access"
import { CONFIRMATION_TTL_SECONDS } from "./auth/oauth"
import { generateSecret, hashCall, hashSecret } from "./auth/secrets"
import {
  buildUrl,
  callApi,
  isAllowedWrite,
  isBlockedRead,
  isDraftProduct,
  isValidPath,
  isWrite,
  needsDraftProduct,
} from "./call-api"
import { OPERATIONS } from "./operations"
import { confirmationSummary, refusedCall } from "./policy"
import { findStorePublishableKey } from "./publishable-key"
import { isRegistered } from "./registered-routes"
import { searchOperations } from "./search"
import type { Api, CallResult, HttpMethod, Query, RefusalCode } from "./types"

export type McpContext = {
  container: MedusaContainer
  baseUrl: string
  endpoint: McpEndpoint
  actor: McpActor
  registeredRoutes: Set<string>
}

type PersonActor = Extract<McpActor, { type: "user" | "customer" }>

type CallInput = {
  method: HttpMethod
  path: string
  query?: Query
  body?: Record<string, unknown>
  confirm_token?: string
}

type Audited = {
  result: CallToolResult
  method?: HttpMethod
  path?: string
  status?: number
  refusal?: RefusalCode
}

const METHOD = z.enum(["GET", "POST", "DELETE"])
const QUERY_VALUE = z.union([z.string(), z.number(), z.boolean()])
const QUERY = z
  .record(z.string(), z.union([QUERY_VALUE, z.array(QUERY_VALUE)]))
  .optional()
  .describe("Query string values. Arrays repeat the key.")
const BODY = z.record(z.string(), z.unknown()).optional().describe("JSON body for POST.")
const CONFIRM_TOKEN = z
  .string()
  .max(200)
  .optional()
  .describe(
    "The confirm_token from a confirmation_required result, sent once the person confirmed, with the same method, path, query and body."
  )
const PUBLISHABLE_KEY = z.string().regex(/^pk_[A-Za-z0-9]+$/).optional()

function result(data: CallResult | Record<string, unknown>, isError = false): CallToolResult {
  return {
    content: [{ type: "text", text: JSON.stringify(data) }],
    structuredContent: data,
    ...(isError ? { isError } : {}),
  }
}

function refusal(code: RefusalCode, message: string): Audited {
  return { result: result({ code, message }, true), refusal: code }
}

async function audit(context: McpContext, tool: string, outcome: Audited): Promise<CallToolResult> {
  const { actor } = context
  try {
    await recordMcpAuditEntryWorkflow(context.container).run({
      input: {
        actor_type: actor.type,
        actor_id: actor.id,
        client_id: actor.type === "api-key" ? null : actor.client_id,
        endpoint: context.endpoint,
        tool,
        method: outcome.method ?? null,
        path: outcome.path ?? null,
        status: outcome.status ?? null,
        refusal_code: outcome.refusal ?? null,
      },
    })
  } catch (error) {
    context.container
      .resolve(ContainerRegistrationKeys.LOGGER)
      .error("[mcp:audit] Couldn't record a tool call", error instanceof Error ? error : undefined)
  }
  return outcome.result
}

async function send(
  context: McpContext,
  input: CallInput,
  headers: Record<string, string>
): Promise<Audited> {
  const base = { method: input.method, path: input.path }
  try {
    const response = await callApi({
      url: buildUrl(context.baseUrl, input.path, input.query),
      method: input.method,
      headers,
      body: input.method === "GET" ? undefined : input.body,
    })
    return { ...base, result: result(response, response.status >= 400), status: response.status }
  } catch (error) {
    const timedOut = error instanceof DOMException && error.name === "TimeoutError"
    const status = timedOut ? 504 : 502
    return {
      ...base,
      status,
      result: result(
        {
          status,
          body: timedOut
            ? "The route took longer than 30 seconds to answer."
            : "The route couldn't be reached.",
          truncated: false,
        },
        true
      ),
    }
  }
}

function invalidPath(api: Api): Audited {
  return refusal(
    "invalid_path",
    `The path must start with /${api}/, have its placeholders filled in, and have no query string or '..'.`
  )
}

function refused(code: "read_not_allowed" | "write_not_allowed"): Audited {
  return refusal(
    code,
    code === "read_not_allowed"
      ? "MCP never reads invites, API keys, workflow runs, automations, notifications, search indexes or MCP connections and audit."
      : "MCP never changes roles, API keys, invites, users, workflow runs, automations or MCP connections, and buyers can't use payment session routes or change their email. Do this in the dashboard or the storefront."
  )
}

async function confirm(
  context: McpContext,
  actor: PersonActor,
  api: Api,
  input: CallInput
): Promise<Audited | undefined> {
  const summary = confirmationSummary(api, input.method, input.path)
  if (!summary) {
    return undefined
  }

  const callHash = hashCall(input)
  if (input.confirm_token) {
    const { result: valid } = await consumeMcpConfirmationWorkflow(context.container).run({
      input: {
        token_hash: hashSecret(input.confirm_token),
        actor_type: actor.type,
        actor_id: actor.id,
        call_hash: callHash,
      },
    })
    return valid
      ? undefined
      : {
          ...refusal(
            "confirmation_invalid",
            "The confirm_token is spent, expired, or was issued for another call. Call again without it to get a new one."
          ),
          method: input.method,
          path: input.path,
        }
  }

  const token = generateSecret("confirm")
  const expiresAt = new Date(Date.now() + CONFIRMATION_TTL_SECONDS * 1000)
  await createMcpConfirmationWorkflow(context.container).run({
    input: {
      token_hash: hashSecret(token),
      actor_type: actor.type,
      actor_id: actor.id,
      call_hash: callHash,
      expires_at: expiresAt,
    },
  })
  return {
    method: input.method,
    path: input.path,
    refusal: "confirmation_required",
    result: result({
      code: "confirmation_required",
      summary,
      message: `Ask the person to confirm: ${summary}. Only once they agree, call again with the same arguments and this confirm_token. It works once, for 5 minutes.`,
      confirm_token: token,
      expires_at: expiresAt.toISOString(),
    }),
  }
}

// Secret API keys keep ADR 0020's rules: read-only unless mcp.allow_writes is
// on, then only the write allow list.
async function apiKeyGuard(
  context: McpContext,
  authorization: string,
  api: Api,
  input: CallInput
): Promise<Audited | undefined> {
  if (!isValidPath(api, input.path)) {
    return invalidPath(api)
  }
  const blocked = refusedCall(api, input.method, input.path, input.body)
  if (blocked) {
    return refused(blocked)
  }

  if (!isWrite(input.method)) {
    return isBlockedRead(input.path) ? refused("read_not_allowed") : undefined
  }

  const settings = await getB2BSettings(context.container)
  if (!settings["mcp.allow_writes"]) {
    return refusal(
      "writes_disabled",
      "Writes are off. Turn on the mcp.allow_writes setting to allow POST and DELETE calls."
    )
  }
  if (!isAllowedWrite(input.method, input.path, input.body)) {
    return refusal(
      "write_not_allowed",
      "With an API key, the MCP tools only create and update companies (name, contact and tax details) and their addresses, customers (names and phone; email only when creating) and their addresses, draft products (create them, with options, and update them while still drafts with no variants: descriptions, media and catalog groupings; no status, variants, prices, gift-card or discount flags, shipping profile or sales channels), and create product categories, tags and types, and delete company and customer addresses, sending only those fields. Sign in as yourself on /mcp/admin to do what your role allows."
    )
  }
  if (needsDraftProduct(input.method, input.path)) {
    const current = await callApi({
      url: buildUrl(context.baseUrl, input.path, { fields: "status,variants.id" }),
      method: "GET",
      headers: { authorization },
    })
    if (current.status !== 200) {
      return { result: result(current, true), status: current.status }
    }
    if (!isDraftProduct(current)) {
      return refusal(
        "write_not_allowed",
        "With an API key, the MCP tools only update draft products without variants. Change other products in the admin."
      )
    }
  }
  context.container
    .resolve(ContainerRegistrationKeys.LOGGER)
    .info(`[mcp] ${input.method} ${input.path} with API key ${context.actor.id}`)
  return undefined
}

async function personGuard(
  context: McpContext,
  actor: PersonActor,
  api: Api,
  input: CallInput,
  jwt: () => string
): Promise<Audited | undefined> {
  const at = { method: input.method, path: input.path }
  if (!isValidPath(api, input.path)) {
    return { ...invalidPath(api), ...at }
  }
  const blocked = refusedCall(api, input.method, input.path, input.body)
  if (blocked) {
    return { ...refused(blocked), ...at }
  }

  if (actor.type === "user") {
    const access = await staffMcpAccess(context.baseUrl, `Bearer ${jwt()}`)
    if (!access.view) {
      return {
        ...refusal(
          "mcp_not_allowed",
          "Your role doesn't include MCP connections. A Super Admin can grant it under Settings > Access control."
        ),
        ...at,
      }
    }
    if (isWrite(input.method) && !access.edit) {
      return {
        ...refusal(
          "mcp_read_only",
          "Your role lets you read through MCP but not make changes. Make this change in the dashboard."
        ),
        ...at,
      }
    }
  }

  return confirm(context, actor, api, input)
}

function personTools(server: McpServer, context: McpContext, actor: PersonActor) {
  let minted: string | undefined
  const jwt = () => (minted ??= mintActorJwt(context.container, actor))
  const staff = actor.type === "user"

  const storeHeaders = async (
    key: string | undefined
  ): Promise<{ headers: Record<string, string> } | { refused: Audited }> => {
    const publishable = key ?? (await findStorePublishableKey(context.container))
    if (!publishable) {
      return {
        refused: refusal(
          "no_publishable_key",
          "The store has no active publishable API key. Create one, or set the MCP store key under Settings > MCP server."
        ),
      }
    }
    return {
      headers: {
        "x-publishable-api-key": publishable,
        ...(staff ? {} : { authorization: `Bearer ${jwt()}` }),
      },
    }
  }

  if (staff) {
    server.registerTool(
      "call_admin_api",
      {
        title: "Call an admin route",
        description:
          "Call a Waylo Commerce admin API route (/admin/...) as the signed-in staff member. Your role decides what is allowed, as in the dashboard. Fill in the path placeholders. Refunds, captures, cancels, completions, price list changes and every DELETE return confirmation_required first: ask the person, then repeat the call with confirm_token.",
        inputSchema: {
          method: METHOD,
          path: z.string().describe("For example /admin/orders or /admin/products/prod_123."),
          query: QUERY,
          body: BODY,
          confirm_token: CONFIRM_TOKEN,
        },
        annotations: { destructiveHint: true, openWorldHint: false },
      },
      async (input) => {
        const outcome =
          (await personGuard(context, actor, "admin", input, jwt)) ??
          (await send(context, input, { authorization: `Bearer ${jwt()}` }))
        return audit(context, "call_admin_api", outcome)
      }
    )
  }

  server.registerTool(
    "call_store_api",
    {
      title: "Call a store route",
      description: staff
        ? "Call a Waylo Commerce store API route (/store/...) as a guest shopper, for example to check what the storefront shows. Uses the store's publishable key unless one is given."
        : "Call a Waylo Commerce store API route (/store/...) as the signed-in buyer: your account, company, approval requests, quotes, carts and orders. Placing an order, accepting a quote, deciding an approval, changing a spending limit and every DELETE return confirmation_required first: ask the person, then repeat the call with confirm_token.",
      inputSchema: {
        method: METHOD,
        path: z.string().describe("For example /store/quotes or /store/approval-requests/apprreq_123."),
        query: QUERY,
        body: BODY,
        confirm_token: CONFIRM_TOKEN,
        ...(staff ? { publishable_api_key: PUBLISHABLE_KEY } : {}),
      },
      annotations: { destructiveHint: true, openWorldHint: false },
    },
    async (input) => {
      const key = "publishable_api_key" in input && typeof input.publishable_api_key === "string"
        ? input.publishable_api_key
        : undefined
      const guarded = await personGuard(context, actor, "store", input, jwt)
      if (guarded) {
        return audit(context, "call_store_api", guarded)
      }
      const prepared = await storeHeaders(key)
      const outcome =
        "refused" in prepared ? prepared.refused : await send(context, input, prepared.headers)
      return audit(context, "call_store_api", outcome)
    }
  )
}

function apiKeyTools(server: McpServer, context: McpContext, authorization: string) {
  server.registerTool(
    "call_admin_api",
    {
      title: "Call an admin route",
      description:
        "Call a Waylo Commerce admin API route (/admin/...) with this connection's API key. Fill in the path placeholders. Only GET is allowed unless the store turned on the mcp.allow_writes setting.",
      inputSchema: {
        method: METHOD,
        path: z.string().describe("For example /admin/companies or /admin/products/prod_123."),
        query: QUERY,
        body: BODY,
      },
    },
    async (input) => {
      const outcome =
        (await apiKeyGuard(context, authorization, "admin", input)) ??
        (await send(context, input, { authorization }))
      return audit(context, "call_admin_api", { method: input.method, path: input.path, ...outcome })
    }
  )

  server.registerTool(
    "call_store_api",
    {
      title: "Call a store route",
      description:
        "Read a Waylo Commerce store API route (/store/...) as a guest shopper, for example products, regions or collections. GET only. Uses the store's publishable key unless one is given.",
      inputSchema: {
        method: z.enum(["GET"]),
        path: z.string().describe("For example /store/products or /store/products/prod_123."),
        query: QUERY,
        publishable_api_key: PUBLISHABLE_KEY,
      },
    },
    async (input) => {
      const guarded = await apiKeyGuard(context, authorization, "store", input)
      if (guarded) {
        return audit(context, "call_store_api", { method: input.method, path: input.path, ...guarded })
      }
      const key = input.publishable_api_key ?? (await findStorePublishableKey(context.container))
      const outcome = key
        ? await send(context, input, { "x-publishable-api-key": key })
        : refusal(
            "no_publishable_key",
            "The store has no active publishable API key. Create one, or pass publishable_api_key."
          )
      return audit(context, "call_store_api", { method: input.method, path: input.path, ...outcome })
    }
  )
}

// One server per request: the transport is stateless, and each request
// carries its own credentials. Each endpoint registers only its own tools, so
// admin tools don't exist on /mcp/store (ADR 0023).
export function createMcpServer(context: McpContext): McpServer {
  const server = new McpServer({ name: "waylo-commerce", version: "2.0.0" })
  const storeOnly = context.endpoint === "store"

  server.registerTool(
    "search_api",
    {
      title: "Search the API",
      description: storeOnly
        ? "Find store API operations (the core storefront routes and the B2B routes: approvals, quotes, company, employees, spending) by keywords. Returns each operation's method, path, summary and the parameter and body field names to call it with. Required body fields end with *."
        : "Find admin and store API operations (the core commerce routes and the B2B routes) by keywords. Returns each operation's method, path, summary and the parameter and body field names to call it with. Required body fields end with *.",
      inputSchema: {
        query: z.string().min(1).max(200).describe('Words to look for, for example "list companies".'),
        ...(storeOnly
          ? {}
          : { api: z.enum(["admin", "store"]).optional().describe("Only this API. Both when omitted.") }),
        limit: z.number().int().min(1).max(50).optional().describe("Default 10."),
      },
      annotations: { readOnlyHint: true },
    },
    async (input) => {
      const { actor } = context
      if (actor.type === "user") {
        const access = await staffMcpAccess(context.baseUrl, `Bearer ${mintActorJwt(context.container, actor)}`)
        if (!access.view) {
          return audit(
            context,
            "search_api",
            refusal(
              "mcp_not_allowed",
              "Your role doesn't include MCP connections. A Super Admin can grant it under Settings > Access control."
            )
          )
        }
      }
      const api: Api | undefined = storeOnly
        ? "store"
        : "api" in input && (input.api === "admin" || input.api === "store")
          ? input.api
          : undefined
      const operations = OPERATIONS.filter((operation) =>
        isRegistered(context.registeredRoutes, operation)
      )
      return audit(context, "search_api", {
        result: result({
          operations: searchOperations(operations, { query: input.query, api, limit: input.limit }),
        }),
      })
    }
  )

  const { actor } = context
  if (actor.type === "api-key") {
    apiKeyTools(server, context, actor.authorization)
  } else {
    personTools(server, context, actor)
  }

  return server
}

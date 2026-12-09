import type { McpEndpoint } from "../../modules/mcp-auth/types"

export type McpActor =
  | { type: "api-key"; id: string; authorization: string }
  | {
      type: "user" | "customer"
      id: string
      auth_identity_id: string
      client_id: string
      grant_id: string
    }

export type McpRequestState = {
  endpoint: McpEndpoint
  actor: McpActor
}

// Set by the endpoint's auth middleware and read by its route, without
// widening Express's request type.
const states = new WeakMap<object, McpRequestState>()

export function setMcpState(req: object, state: McpRequestState): void {
  states.set(req, state)
}

export function getMcpState(req: object): McpRequestState | undefined {
  return states.get(req)
}

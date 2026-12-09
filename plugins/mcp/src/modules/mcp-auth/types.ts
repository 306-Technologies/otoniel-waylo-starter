export type McpEndpoint = "admin" | "store"

export type McpActorType = "user" | "customer"

export type ConsumedCode = {
  id: string
  grant_id: string
  code_challenge: string
  redirect_uri: string
}

export type ConsumedRefreshToken =
  | { status: "valid"; id: string; grant_id: string }
  | { status: "reused"; grant_id: string }
  | { status: "invalid" }

export type ConsumedConfirmation = {
  actor_type: string
  actor_id: string
  call_hash: string
}

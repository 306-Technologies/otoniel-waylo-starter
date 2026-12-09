import type {
  ICustomerModuleService,
  IUserModuleService,
  MedusaContainer,
} from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { MCP_AUTH_MODULE } from "../../modules/mcp-auth"
import type McpAuthModuleService from "../../modules/mcp-auth/service"
import type { McpEndpoint } from "../../modules/mcp-auth/types"
import type { McpActor } from "./actor"
import { ENDPOINT_ACTOR } from "./oauth"
import { hashSecret, isSecret } from "./secrets"

// The person behind an access token, if it is live, bound to this endpoint,
// its grant isn't revoked and the person still exists.
export async function verifyAccessToken(
  container: MedusaContainer,
  token: string,
  endpoint: McpEndpoint
): Promise<McpActor | undefined> {
  if (!isSecret("access", token)) {
    return undefined
  }

  const service = container.resolve<McpAuthModuleService>(MCP_AUTH_MODULE)
  const [stored] = await service.listMcpTokens(
    { token_hash: hashSecret(token), type: "access", expires_at: { $gt: new Date() } },
    { select: ["grant_id"] }
  )
  if (!stored) {
    return undefined
  }

  const [grant] = await service.listMcpGrants(
    { id: stored.grant_id, revoked_at: null, endpoint },
    { select: ["id", "client_id", "actor_type", "actor_id", "auth_identity_id"] }
  )
  if (!grant || grant.actor_type !== ENDPOINT_ACTOR[endpoint]) {
    return undefined
  }

  const exists =
    grant.actor_type === "user"
      ? (await container.resolve<IUserModuleService>(Modules.USER).listUsers({ id: grant.actor_id }, { select: ["id"] })).length > 0
      : (await container.resolve<ICustomerModuleService>(Modules.CUSTOMER).listCustomers({ id: grant.actor_id }, { select: ["id"] })).length > 0
  if (!exists) {
    return undefined
  }

  return {
    type: grant.actor_type,
    id: grant.actor_id,
    auth_identity_id: grant.auth_identity_id,
    client_id: grant.client_id,
    grant_id: grant.id,
  }
}

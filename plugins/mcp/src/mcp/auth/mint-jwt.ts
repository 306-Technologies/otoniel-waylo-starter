import type { ConfigModule, MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, generateJwtToken, MedusaError } from "@medusajs/framework/utils"
import { MINTED_JWT_TTL } from "./oauth"

// A short-lived Medusa token for the signed-in person, so each route, its
// validation and the access-control guard see the same actor they'd see from
// the dashboard or the storefront.
export function mintActorJwt(
  container: MedusaContainer,
  actor: { type: "user" | "customer"; id: string; auth_identity_id: string }
): string {
  const { http } = container.resolve<ConfigModule>(ContainerRegistrationKeys.CONFIG_MODULE).projectConfig
  if (!http.jwtSecret) {
    throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, "No JWT secret is configured")
  }
  return generateJwtToken(
    {
      actor_id: actor.id,
      actor_type: actor.type,
      auth_identity_id: actor.auth_identity_id,
      app_metadata: { [`${actor.type}_id`]: actor.id },
      user_metadata: {},
    },
    { secret: http.jwtSecret, expiresIn: MINTED_JWT_TTL, jwtOptions: http.jwtOptions }
  )
}

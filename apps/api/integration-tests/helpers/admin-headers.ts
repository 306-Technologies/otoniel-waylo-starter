import type { IUserModuleService, MedusaContainer } from "@medusajs/framework/types"
import { generateJwtToken, Modules } from "@medusajs/framework/utils"

// Signs in as a fresh admin user by minting the token Medusa's admin auth
// accepts. Uses the test JWT secret from medusa-config.ts. Test-only.
export async function createAdminHeaders(container: MedusaContainer) {
  const users = container.resolve<IUserModuleService>(Modules.USER)
  const user = await users.createUsers({
    email: `admin-${Date.now()}@example.test`,
  })
  const token = generateJwtToken(
    {
      actor_id: user.id,
      actor_type: "user",
      auth_identity_id: `authid_test_${user.id}`,
      app_metadata: { user_id: user.id },
    },
    { secret: process.env.JWT_SECRET || "supersecret", expiresIn: "1d" }
  )

  return { authorization: `Bearer ${token}` }
}

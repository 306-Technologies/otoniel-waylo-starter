import type { IAuthModuleService } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"

// Compensation only. When signup fails after the customer account was made,
// Medusa's own rollback of setAuthAppMetadataStep deletes `customer_id` from
// the metadata object and saves it, but the update merges app_metadata, so the
// key survives. setAuthAppMetadataStep treats any present key as taken (even
// null), so the registration token could never sign up again (checked on
// 2.22.0). Writing the key as undefined removes it.
export const releaseAuthIdentityOnFailureStep = createStep(
  "release-auth-identity-on-failure",
  async (input: { auth_identity_id: string }) => {
    return new StepResponse(undefined, input.auth_identity_id)
  },
  async (authIdentityId, { container }) => {
    if (!authIdentityId) {
      return
    }

    const auth = container.resolve<IAuthModuleService>(Modules.AUTH)
    // The update merges objects, so an `undefined` value overwrites the key
    // and JSON serialization then drops it.
    await auth.updateAuthIdentities({
      id: authIdentityId,
      app_metadata: { customer_id: undefined },
    })
  }
)

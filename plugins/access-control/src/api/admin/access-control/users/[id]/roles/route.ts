import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import type { AccessUser } from "@waylo-commerce/types"
import type { SetUserAccessRoles } from "../../../../../../schemas/access-control"
import { setUserAccessRolesWorkflow } from "../../../../../../workflows/set-user-access-roles"
import { retrieveAccessUser } from "../../../../../projections/access-user"

export async function POST(
  req: AuthenticatedMedusaRequest<SetUserAccessRoles>,
  res: MedusaResponse<{ user: AccessUser }>
) {
  await setUserAccessRolesWorkflow(req.scope).run({
    input: {
      user_id: req.params.id,
      role_ids: req.validatedBody.role_ids,
      assigned_by: req.auth_context.actor_id,
    },
  })

  res.status(200).json({
    user: await retrieveAccessUser(req.scope, req.params.id),
  })
}

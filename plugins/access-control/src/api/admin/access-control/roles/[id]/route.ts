import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import type { AccessRole } from "@waylo-commerce/types"
import type { UpdateAccessRole } from "../../../../../schemas/access-control"
import { deleteAccessRoleWorkflow } from "../../../../../workflows/delete-access-role"
import { updateAccessRoleWorkflow } from "../../../../../workflows/update-access-role"
import { retrieveAccessRole } from "../../../../projections/access-role"

export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ access_role: AccessRole }>
) {
  res.status(200).json({
    access_role: await retrieveAccessRole(req.scope, req.params.id),
  })
}

export async function POST(
  req: AuthenticatedMedusaRequest<UpdateAccessRole>,
  res: MedusaResponse<{ access_role: AccessRole }>
) {
  await updateAccessRoleWorkflow(req.scope).run({
    input: { ...req.validatedBody, id: req.params.id },
  })

  res.status(200).json({
    access_role: await retrieveAccessRole(req.scope, req.params.id),
  })
}

export async function DELETE(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ id: string; object: "access_role"; deleted: true }>
) {
  await deleteAccessRoleWorkflow(req.scope).run({
    input: { id: req.params.id },
  })

  res.status(200).json({ id: req.params.id, object: "access_role", deleted: true })
}

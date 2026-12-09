import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import type { AccessRole } from "@waylo-commerce/types"
import type {
  CreateAccessRole,
  ListAccessRolesQuery,
} from "../../../../schemas/access-control"
import { createAccessRoleWorkflow } from "../../../../workflows/create-access-role"
import {
  listAccessRoles,
  retrieveAccessRole,
} from "../../../projections/access-role"

export async function GET(
  req: AuthenticatedMedusaRequest<unknown, ListAccessRolesQuery>,
  res: MedusaResponse<{
    access_roles: AccessRole[]
    count: number
    limit: number
    offset: number
  }>
) {
  const { skip = 0, take, order } = req.queryConfig.pagination
  const { access_roles, count } = await listAccessRoles(
    req.scope,
    {},
    { skip, take, order }
  )

  res.status(200).json({
    access_roles,
    count,
    limit: take ?? access_roles.length,
    offset: skip,
  })
}

export async function POST(
  req: AuthenticatedMedusaRequest<CreateAccessRole>,
  res: MedusaResponse<{ access_role: AccessRole }>
) {
  const { result } = await createAccessRoleWorkflow(req.scope).run({
    input: req.validatedBody,
  })

  res.status(201).json({
    access_role: await retrieveAccessRole(req.scope, result.id),
  })
}

import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { ACCESS_CONTROL_MODULE } from "../../modules/access-control"
import type AccessControlModuleService from "../../modules/access-control/service"

export type SetAccessRolePermissionsStepInput = {
  role_id: string
  permissions: string[]
}

// Adds the missing keys, then removes the dropped ones, undoing the additions
// if the removal fails, so the role never ends up half changed.
async function replacePermissions(
  service: AccessControlModuleService,
  roleId: string,
  next: string[]
): Promise<string[]> {
  const current = await service.listAccessRolePermissions({ role_id: roleId })
  const previous = current.map((row) => row.permission)
  const wanted = new Set(next)

  const additions = [...wanted]
    .filter((permission) => !previous.includes(permission))
    .map((permission) => ({ role_id: roleId, permission }))
  const added = additions.length
    ? await service.createAccessRolePermissions(additions)
    : []
  try {
    const dropped = current.filter((row) => !wanted.has(row.permission))
    if (dropped.length) {
      await service.deleteAccessRolePermissions(dropped.map((row) => row.id))
    }
  } catch (error) {
    if (added.length) {
      await service.deleteAccessRolePermissions(added.map((row) => row.id))
    }
    throw error
  }

  return previous
}

export const setAccessRolePermissionsStep = createStep(
  "set-access-role-permissions",
  async (input: SetAccessRolePermissionsStepInput, { container }) => {
    const service =
      container.resolve<AccessControlModuleService>(ACCESS_CONTROL_MODULE)
    const previous = await replacePermissions(
      service,
      input.role_id,
      input.permissions
    )

    return new StepResponse(undefined, {
      role_id: input.role_id,
      permissions: previous,
    })
  },
  async (previous, { container }) => {
    if (!previous) {
      return
    }

    await replacePermissions(
      container.resolve<AccessControlModuleService>(ACCESS_CONTROL_MODULE),
      previous.role_id,
      previous.permissions
    )
  }
)

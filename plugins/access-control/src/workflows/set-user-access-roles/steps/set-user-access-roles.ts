import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { ACCESS_CONTROL_MODULE } from "../../../modules/access-control"
import type AccessControlModuleService from "../../../modules/access-control/service"

export type SetUserAccessRolesStepInput = {
  user_id: string
  role_ids: string[]
  assigned_by: string | null
}

// Adds the missing roles, then removes the dropped ones, undoing the
// additions if the removal fails.
async function replaceRoles(
  service: AccessControlModuleService,
  { user_id, role_ids, assigned_by }: SetUserAccessRolesStepInput
): Promise<string[]> {
  const current = await service.listAccessUserRoles({ user_id })
  const previous = current.map((row) => row.role_id)
  const wanted = new Set(role_ids)

  const additions = [...wanted]
    .filter((role_id) => !previous.includes(role_id))
    .map((role_id) => ({ user_id, role_id, assigned_by }))
  const added = additions.length
    ? await service.createAccessUserRoles(additions)
    : []
  try {
    const dropped = current.filter((row) => !wanted.has(row.role_id))
    if (dropped.length) {
      await service.deleteAccessUserRoles(dropped.map((row) => row.id))
    }
  } catch (error) {
    if (added.length) {
      await service.deleteAccessUserRoles(added.map((row) => row.id))
    }
    throw error
  }

  return previous
}

export const setUserAccessRolesStep = createStep(
  "set-user-access-roles",
  async (input: SetUserAccessRolesStepInput, { container }) => {
    const service =
      container.resolve<AccessControlModuleService>(ACCESS_CONTROL_MODULE)
    const previous = await replaceRoles(service, input)

    return new StepResponse(undefined, {
      user_id: input.user_id,
      role_ids: previous,
      assigned_by: input.assigned_by,
    })
  },
  async (previous, { container }) => {
    if (!previous) {
      return
    }

    await replaceRoles(
      container.resolve<AccessControlModuleService>(ACCESS_CONTROL_MODULE),
      previous
    )
  }
)

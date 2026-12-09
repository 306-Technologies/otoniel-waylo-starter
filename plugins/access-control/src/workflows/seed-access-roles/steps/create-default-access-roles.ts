import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { DEFAULT_ROLES } from "../../../access/permissions"
import { ACCESS_CONTROL_MODULE } from "../../../modules/access-control"
import type AccessControlModuleService from "../../../modules/access-control/service"

// Creates the system roles that don't exist yet with their permissions. Roles
// that exist are left alone, so a merchant's edits to them survive.
export const createDefaultAccessRolesStep = createStep(
  "create-default-access-roles",
  async (_input: void, { container }) => {
    const service =
      container.resolve<AccessControlModuleService>(ACCESS_CONTROL_MODULE)
    const existing = await service.listAccessRoles(
      { is_system: true },
      { select: ["name"] }
    )
    const missing = DEFAULT_ROLES.filter(
      (role) => !existing.some((row) => row.name === role.name)
    )
    if (!missing.length) {
      return new StepResponse([], [])
    }

    const created = await service.createAccessRoles(
      missing.map(({ name, description, is_super_admin }) => ({
        name,
        description,
        is_super_admin,
        is_system: true,
      }))
    )
    const createdIds = created.map((role) => role.id)
    const idByName = new Map(created.map((role) => [role.name, role.id]))
    try {
      const permissions = missing.flatMap((role) => {
        const roleId = idByName.get(role.name)
        if (!roleId) {
          throw new MedusaError(
            MedusaError.Types.UNEXPECTED_STATE,
            `Role "${role.name}" was not created`
          )
        }
        return role.permissions.map((permission) => ({
          role_id: roleId,
          permission,
        }))
      })
      if (permissions.length) {
        await service.createAccessRolePermissions(permissions)
      }
    } catch (error) {
      await service.deleteAccessRoles(createdIds)
      throw error
    }

    return new StepResponse(createdIds, createdIds)
  },
  async (ids, { container }) => {
    if (!ids?.length) {
      return
    }

    await container
      .resolve<AccessControlModuleService>(ACCESS_CONTROL_MODULE)
      .deleteAccessRoles(ids)
  }
)

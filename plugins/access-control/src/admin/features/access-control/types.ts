import type {
  AccessAreaSummary,
  AccessLevel,
  AccessRole,
  AccessUser,
  AdminAccess,
  AdminApiComponents,
  AdminApiOperations,
} from "@waylo-commerce/types"

type Schemas = AdminApiComponents["schemas"]
type Ok<Operation extends keyof AdminApiOperations> = AdminApiOperations[Operation] extends {
  responses: { 200: { content: { "application/json": infer Body } } }
}
  ? Body
  : never

export type { AccessAreaSummary, AccessLevel, AccessRole, AccessUser, AdminAccess }

export type CreateAccessRoleBody = Schemas["CreateAccessRole"]
export type UpdateAccessRoleBody = Schemas["UpdateAccessRole"]

export type AccessAreasResponse = Ok<"listAdminAccessAreas">
export type AccessMeResponse = Ok<"getAdminAccessControlMe">
export type AccessRoleResponse = Ok<"getAdminAccessRole">
export type AccessUserResponse = Ok<"getAdminAccessUser">
export type ListAccessRolesResponse = Ok<"listAdminAccessRoles">
export type ListAccessUsersResponse = Ok<"listAdminAccessUsers">
export type ListQuery = { limit: number; offset: number; order?: string }

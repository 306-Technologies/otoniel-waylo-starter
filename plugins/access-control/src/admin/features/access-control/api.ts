import { sdk } from "../../lib/sdk"
import type {
  AccessAreasResponse,
  AccessRoleResponse,
  AccessUserResponse,
  CreateAccessRoleBody,
  ListAccessRolesResponse,
  ListAccessUsersResponse,
  ListQuery,
  UpdateAccessRoleBody,
} from "./types"

export const accessControlApi = {
  areas: () => sdk.client.fetch<AccessAreasResponse>("/admin/access-control/areas"),
  listRoles: (query: ListQuery) =>
    sdk.client.fetch<ListAccessRolesResponse>("/admin/access-control/roles", {
      query,
    }),
  retrieveRole: (id: string) =>
    sdk.client.fetch<AccessRoleResponse>(`/admin/access-control/roles/${encodeURIComponent(id)}`),
  createRole: (body: CreateAccessRoleBody) =>
    sdk.client.fetch<AccessRoleResponse>("/admin/access-control/roles", {
      method: "POST",
      body,
    }),
  updateRole: (id: string, body: UpdateAccessRoleBody) =>
    sdk.client.fetch<AccessRoleResponse>(`/admin/access-control/roles/${encodeURIComponent(id)}`, {
      method: "POST",
      body,
    }),
  deleteRole: (id: string) =>
    sdk.client.fetch<{ id: string; deleted: true }>(
      `/admin/access-control/roles/${encodeURIComponent(id)}`,
      { method: "DELETE" }
    ),
  listUsers: (query: ListQuery) =>
    sdk.client.fetch<ListAccessUsersResponse>("/admin/access-control/users", {
      query,
    }),
  retrieveUser: (id: string) =>
    sdk.client.fetch<AccessUserResponse>(`/admin/access-control/users/${encodeURIComponent(id)}`),
  setUserRoles: (id: string, roleIds: string[]) =>
    sdk.client.fetch<AccessUserResponse>(
      `/admin/access-control/users/${encodeURIComponent(id)}/roles`,
      { method: "POST", body: { role_ids: roleIds } }
    ),
}

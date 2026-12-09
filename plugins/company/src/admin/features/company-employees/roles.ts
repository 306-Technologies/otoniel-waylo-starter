import type { CompanyRole } from "./types"

export const ROLES: { value: CompanyRole; label: string }[] = [
  { value: "owner", label: "Owner" },
  { value: "admin", label: "Admin" },
  { value: "buyer", label: "Buyer" },
  { value: "viewer", label: "Viewer" },
]

export const roleLabel = (role: CompanyRole) =>
  ROLES.find((r) => r.value === role)?.label ?? role

export type AccessAreaGroup =
  | "Orders"
  | "B2B"
  | "Catalog"
  | "Customers"
  | "Marketing"
  | "Other"
  | "General settings"
  | "Developer settings"

export type AccessArea = {
  key: string
  label: string
  group: AccessAreaGroup
  description: string
  pages: string[]
  routes: string[]
  restrict_reads?: boolean
  // Writes are for Super Admins only, e.g. API keys: a secret key isn't
  // limited by roles, so creating one would grant everything.
  super_admin_writes?: boolean
  // The permissions the area offers, when it has no routes of its own.
  actions?: AccessAction[]
}

export type AccessAction = "view" | "edit" | "delete"

export type AccessLevel = "none" | "view" | "edit" | "full"

export type AccessPermission = {
  key: string
  area: string
  action: AccessAction
  label: string
}

export type UserAccess = {
  user_id: string
  is_super_admin: boolean
  granted: string[]
  roles: { id: string; name: string; is_super_admin: boolean }[]
  uses_fallback_role: boolean
}

export type AccessDecision =
  | { allowed: true }
  | { allowed: false; reason: "super_admin_only" }
  | { allowed: false; reason: "missing_permission"; permission: string }

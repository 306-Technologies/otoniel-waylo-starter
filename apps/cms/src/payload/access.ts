import type { Access, FieldAccess, PayloadRequest } from "payload"

// Access checks read `req.user`, which Payload loads from the database on every request
// (JWT and API key alike), so a role change applies on the next request. Never read the token.

// People: `admin`, `editor`. API keys only, never the admin panel: `preview` (draft reads,
// ADR 0017), `sync` (Medusa writes the catalog) and `storefront` (reads the catalog), ADR 0019.
export const ROLES = ["admin", "editor", "preview", "sync", "storefront"] as const
export type Role = (typeof ROLES)[number]

const roleOf = (req: PayloadRequest): Role | undefined => {
  const role: unknown = req.user?.role
  return (ROLES as readonly unknown[]).includes(role)
    ? (role as Role)
    : undefined
}

export const isAdminRequest = (req: PayloadRequest): boolean =>
  Boolean(req.user) && roleOf(req) === "admin"

// A person on the CMS staff. Only staff use the admin panel or change pages, media and the theme.
export const isStaffRequest = (req: PayloadRequest): boolean => {
  const role = roleOf(req)
  return role === "admin" || role === "editor"
}

// Staff and the preview user, the only callers who may see drafts.
export const canReadDraftsRequest = (req: PayloadRequest): boolean =>
  isStaffRequest(req) || roleOf(req) === "preview"

export const staffOnly: Access = ({ req }) => isStaffRequest(req)
export const isAdmin: Access = ({ req }) => isAdminRequest(req)
export const canReadDrafts: Access = ({ req }) => canReadDraftsRequest(req)
export const isAdminField: FieldAccess = ({ req }) => isAdminRequest(req)

// The catalog (ADR 0019): Medusa writes it with the `sync` key, the storefront server reads it
// with the `storefront` key, staff read it and edit their own fields. `preview` and anonymous
// callers never see it, because products can be limited to channels and companies.
export const isSyncRequest = (req: PayloadRequest): boolean =>
  roleOf(req) === "sync"

export const canReadCatalogRequest = (req: PayloadRequest): boolean => {
  const role = roleOf(req)
  return isStaffRequest(req) || role === "sync" || role === "storefront"
}

export const syncOnly: Access = ({ req }) => isSyncRequest(req)
export const canReadCatalog: Access = ({ req }) => canReadCatalogRequest(req)
export const syncOrStaff: Access = ({ req }) =>
  isSyncRequest(req) || isStaffRequest(req)
export const syncField: FieldAccess = ({ req }) => isSyncRequest(req)
export const staffField: FieldAccess = ({ req }) => isStaffRequest(req)
export const nobody: Access & FieldAccess = () => false

// Storefront content that isn't a page (the sign-in panel): staff read it to edit it, the
// storefront server reads it with the `storefront` key. Anonymous callers never do (AGENTS.md).
export const canReadStorefrontContentRequest = (req: PayloadRequest): boolean =>
  isStaffRequest(req) || roleOf(req) === "storefront"

export const canReadStorefrontContent: Access = ({ req }) =>
  canReadStorefrontContentRequest(req)

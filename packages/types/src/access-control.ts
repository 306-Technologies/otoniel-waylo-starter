import type { components as AdminComponents } from "./generated/admin-api";

/**
 * Access control types generated from docs/specs/openapi, which is the
 * source of truth. Change the spec, then run `pnpm specs:generate`.
 */
type Schemas = AdminComponents["schemas"];

export type AccessLevel = Schemas["AccessLevel"];

export type AccessAreaSummary = Schemas["AccessArea"];

export type AccessRole = Schemas["AccessRole"];

export type AccessRoleSummary = Schemas["AccessRoleSummary"];

export type AccessUser = Schemas["AccessUser"];

export type AdminAccess = Schemas["AdminAccess"];

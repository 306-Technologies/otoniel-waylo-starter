import type { components as AdminComponents } from "./generated/admin-api";

/**
 * CMS sync types generated from docs/specs/openapi, which is the source of
 * truth. Change the spec, then run `pnpm specs:generate`.
 */
type Schemas = AdminComponents["schemas"];

export type CmsSyncEntity = Schemas["CmsSyncEntity"];

export type CmsSyncItem = Schemas["CmsSyncItem"];

export type CmsSyncItemStatus = Schemas["CmsSyncItemStatus"];

export type CmsSyncRun = Schemas["CmsSyncRun"];

export type CmsSyncRunStatus = Schemas["CmsSyncRunStatus"];

export type CmsSyncStatus = Schemas["CmsSyncStatus"];

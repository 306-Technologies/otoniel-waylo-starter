import type { components as AdminComponents } from "./generated/admin-api";

/**
 * Quote types generated from docs/specs/openapi, which is the source of
 * truth. Change the spec, then run `pnpm specs:generate`.
 */
type Schemas = AdminComponents["schemas"];

export type QuoteStatus = Schemas["QuoteStatus"];

export type QuoteErrorCode = Schemas["QuoteErrorCode"];

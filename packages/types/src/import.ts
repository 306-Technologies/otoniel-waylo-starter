import type { components as AdminComponents } from "./generated/admin-api";

/**
 * Import types generated from docs/specs/openapi, which is the source
 * of truth. Change the spec, then run `pnpm specs:generate`.
 */
type Schemas = AdminComponents["schemas"];

export type Import = Schemas["Import"];

export type ImportCounts = Schemas["ImportCounts"];

export type ImportField = Schemas["ImportField"];

export type ImportFormat = Schemas["ImportFormat"];

export type ImportMapping = Schemas["ImportMapping"];

export type ImportPlatform = Schemas["ImportPlatform"];

export type ImportProduct = Schemas["ImportProduct"];

export type ImportProductDetail = Schemas["ImportProductDetail"];

export type ImportProductData = Schemas["ImportProductData"];

export type ImportVariantData = Schemas["ImportVariantData"];

export type ImportProductAction = Schemas["ImportProductAction"];

export type ImportProductOutcome = Schemas["ImportProductOutcome"];

export type ImportStatus = Schemas["ImportStatus"];

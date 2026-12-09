import type { components } from "./generated/admin-api";
import type { components as StoreComponents } from "./generated/store-api";

/**
 * Tenant B2B settings with defaults merged. Generated from the `B2BSettings`
 * schema in docs/specs/openapi, which is the source of truth. Change the spec,
 * then run `pnpm specs:generate`.
 */
export type B2BSettings = components["schemas"]["B2BSettings"];

export type B2BSettingKey = keyof B2BSettings;

export type CatalogVisibility = B2BSettings["catalog.visibility"];

export type CatalogMode = B2BSettings["catalog.mode"];

export type StoreB2BSettings = StoreComponents["schemas"]["StoreB2BSettings"];

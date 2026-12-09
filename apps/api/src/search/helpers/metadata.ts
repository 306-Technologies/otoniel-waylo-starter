import { search } from "@medusajs/framework/utils";

/**
 * The product metadata keys indexed as facets, each as `metadata_<key>`. Adding
 * one is a schema change: the index is rebuilt on the next `db:migrate` and boot.
 */
const facetField = () =>
  search.keyword().array().filterable().facetable().retrievable();

export const metadataFields = {
  metadata_brand: facetField(),
  metadata_manufacturer: facetField(),
};

export type MetadataFacets = {
  [K in keyof typeof metadataFields]: string[];
};

const toValues = (value: unknown): string[] =>
  (Array.isArray(value) ? value : [value])
    .filter(
      (entry): entry is string | number | boolean =>
        typeof entry === "string" ||
        typeof entry === "number" ||
        typeof entry === "boolean",
    )
    .map((entry) => String(entry).trim())
    .filter(Boolean);

const facetValues = (value: unknown): string[] =>
  Array.from(new Set(toValues(value)));

export function toMetadataFacets(
  metadata: Record<string, unknown> | null | undefined,
): MetadataFacets {
  return {
    metadata_brand: facetValues(metadata?.brand),
    metadata_manufacturer: facetValues(metadata?.manufacturer),
  };
}

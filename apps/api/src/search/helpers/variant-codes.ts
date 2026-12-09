export type VariantCodeRow = {
  sku?: string | null;
  barcode?: string | null;
  ean?: string | null;
  upc?: string | null;
};

export const VARIANT_CODE_GRAPH_FIELDS = [
  "variants.sku",
  "variants.barcode",
  "variants.ean",
  "variants.upc",
];

const distinct = (values: (string | null | undefined)[]): string[] =>
  Array.from(
    new Set(
      values
        .map((value) => value?.trim())
        .filter((value): value is string => Boolean(value)),
    ),
  );

/** Every variant's SKU, and its barcode, EAN and UPC as one list of barcodes. */
export function toVariantCodes(
  variants: (VariantCodeRow | null)[] | null | undefined,
): { skus: string[]; barcodes: string[] } {
  const rows = (variants ?? []).filter((variant): variant is VariantCodeRow =>
    Boolean(variant),
  );

  return {
    skus: distinct(rows.map((variant) => variant.sku)),
    barcodes: distinct(
      rows.flatMap((variant) => [variant.barcode, variant.ean, variant.upc]),
    ),
  };
}

import type {
  RemoteQueryFunction,
  SearchTypes,
} from "@medusajs/framework/types";

const RESOLVE_BATCH_SIZE = 200;

// Core emits either a single `{ id }` or a batch of them.
function payloadIds(data: unknown): string[] {
  return (Array.isArray(data) ? data : [data])
    .map((entry) => (entry as { id?: string } | undefined)?.id)
    .filter((id): id is string => Boolean(id));
}

/**
 * The products behind rows of another entity, read through `query.graph`.
 * Deleted rows are soft-deleted, so they're still readable with `withDeleted`,
 * which is how a deleted variant or category still leads back to its products.
 */
async function relatedProductIds(
  query: RemoteQueryFunction,
  entity: string,
  fields: string[],
  ids: string[],
  pick: (row: Record<string, any>) => (string | null | undefined)[],
  withDeleted: boolean,
): Promise<string[]> {
  const { data } = await query.graph({
    entity,
    fields,
    filters: { id: ids },
    withDeleted,
  });

  return (data as Record<string, any>[])
    .flatMap(pick)
    .filter((id): id is string => Boolean(id));
}

function productIdsOf(products: unknown): (string | undefined)[] {
  return Array.isArray(products)
    ? products.map((product: { id?: string } | null) => product?.id)
    : [];
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

function variantProductIdsOf(inventoryItem: unknown): (string | undefined)[] {
  const variants = isRecord(inventoryItem) ? inventoryItem.variants : undefined;

  return Array.isArray(variants)
    ? variants.map((variant: unknown) =>
        isRecord(variant) && typeof variant.product_id === "string"
          ? variant.product_id
          : undefined,
      )
    : [];
}

function attributeProductIdsOf(values: unknown): (string | undefined)[] {
  return Array.isArray(values)
    ? values.map((value: unknown) =>
        isRecord(value) && typeof value.product_id === "string"
          ? value.product_id
          : undefined,
      )
    : [];
}

/**
 * Deleting a sales channel removes its product links, so the products can no
 * longer be found through `query.graph`. The index still holds the channel on
 * each document, which is what's searched here.
 */
async function productIdsInSalesChannels(
  query: RemoteQueryFunction,
  salesChannelIds: string[],
): Promise<string[]> {
  const ids: string[] = [];
  let skip = 0;

  while (true) {
    const { search_result: result } = await query.search({
      entity: "product",
      fields: ["id"],
      filters: { sales_channel_ids: salesChannelIds },
      pagination: { skip, take: RESOLVE_BATCH_SIZE },
    });

    ids.push(...result.hits.map((hit) => hit.id));

    if (result.hits.length < RESOLVE_BATCH_SIZE) {
      return ids;
    }

    skip += RESOLVE_BATCH_SIZE;
  }
}

/**
 * The products an event affects. A product event carries them directly; an
 * event about a variant, option, tag, category, collection, type, attribute,
 * inventory level, reservation or sales channel is mapped to the products
 * behind it.
 */
export async function resolveProductIds(
  event: { name: string; data: unknown },
  { container: { query } }: SearchTypes.SearchIngestionContext,
): Promise<string[]> {
  const ids = payloadIds(event.data);

  if (!ids.length) {
    return [];
  }

  const [entity] = event.name.split(".");
  const deleted = event.name.endsWith(".deleted");

  switch (entity) {
    case "product":
      return ids;
    case "product-variant":
      return relatedProductIds(
        query,
        "product_variant",
        ["product_id"],
        ids,
        (row) => [row.product_id],
        deleted,
      );
    // Options are shared between products, so an option leads to all of them.
    case "product-option":
      return relatedProductIds(
        query,
        "product_option",
        ["products.id"],
        ids,
        (row) => productIdsOf(row.products),
        deleted,
      );
    case "product-option-value":
      return relatedProductIds(
        query,
        "product_option_value",
        ["option.products.id"],
        ids,
        (row) => productIdsOf(row.option?.products),
        deleted,
      );
    case "product-tag":
      return relatedProductIds(
        query,
        "product_tag",
        ["products.id"],
        ids,
        (row) => (row.products ?? []).map((product: any) => product?.id),
        deleted,
      );
    case "product-category":
      return relatedProductIds(
        query,
        "product_category",
        ["products.id"],
        ids,
        (row) => (row.products ?? []).map((product: any) => product?.id),
        deleted,
      );
    case "product-collection":
      return relatedProductIds(
        query,
        "product_collection",
        ["products.id"],
        ids,
        (row) => productIdsOf(row.products),
        deleted,
      );
    case "product-type":
      return relatedProductIds(
        query,
        "product_type",
        ["products.id"],
        ids,
        (row) => productIdsOf(row.products),
        deleted,
      );
    // Stock moves through levels and reservations, both kept per inventory
    // item, which leads to the variants and so the products that use it.
    case "inventory-level":
      return relatedProductIds(
        query,
        "inventory_level",
        ["inventory_item.variants.product_id"],
        ids,
        (row) => variantProductIdsOf(row.inventory_item),
        deleted,
      );
    case "reservation-item":
      return relatedProductIds(
        query,
        "reservation_item",
        ["inventory_item.variants.product_id"],
        ids,
        (row) => variantProductIdsOf(row.inventory_item),
        deleted,
      );
    // An attribute, or one of its options, leads to every product with a
    // value for it. A deleted attribute's values are soft-deleted with it.
    case "product-attribute":
      return relatedProductIds(
        query,
        "product_attribute",
        ["values.product_id"],
        ids,
        (row) => attributeProductIdsOf(row.values),
        deleted,
      );
    case "sales-channel":
      return productIdsInSalesChannels(query, ids);
    default:
      return [];
  }
}

type StockLevelRow = {
  location_id?: string | null;
  stocked_quantity?: number | string | null;
  reserved_quantity?: number | string | null;
};

type InventoryItemLinkRow = {
  required_quantity?: number | null;
  inventory?: { location_levels?: (StockLevelRow | null)[] | null } | null;
};

export type StockVariantRow = {
  manage_inventory?: boolean | null;
  inventory_items?: (InventoryItemLinkRow | null)[] | null;
};

export type StockSalesChannelRow = {
  stock_locations?: ({ id?: string | null } | null)[] | null;
};

export const STOCK_GRAPH_FIELDS = [
  "variants.manage_inventory",
  "variants.inventory_items.required_quantity",
  "variants.inventory_items.inventory.location_levels.location_id",
  "variants.inventory_items.inventory.location_levels.stocked_quantity",
  "variants.inventory_items.inventory.location_levels.reserved_quantity",
  "sales_channels.stock_locations.id",
];

const toQuantity = (value: number | string | null | undefined): number => {
  const quantity = Number(value ?? 0);
  return Number.isFinite(quantity) ? quantity : 0;
};

function availableAt(
  item: InventoryItemLinkRow,
  locationIds: Set<string>,
): number {
  return (item.inventory?.location_levels ?? []).reduce((sum, level) => {
    if (!level?.location_id || !locationIds.has(level.location_id)) {
      return sum;
    }

    return (
      sum +
      toQuantity(level.stocked_quantity) -
      toQuantity(level.reserved_quantity)
    );
  }, 0);
}

// Same rule as Medusa's variant availability: every inventory item of a kit
// must cover its required quantity. Backorders don't count as stock.
function variantInStock(
  variant: StockVariantRow | null,
  locationIds: Set<string>,
): boolean {
  if (!variant) {
    return false;
  }

  if (variant.manage_inventory === false) {
    return true;
  }

  const items = (variant.inventory_items ?? []).filter(
    (item): item is InventoryItemLinkRow => Boolean(item),
  );

  return (
    items.length > 0 &&
    items.every((item) => {
      const required = item.required_quantity ?? 1;
      return required > 0 && availableAt(item, locationIds) >= required;
    })
  );
}

/**
 * Whether any variant can ship from a stock location of the sales channels the
 * product is sold in.
 */
export function isInStock(
  variants: (StockVariantRow | null)[] | null | undefined,
  salesChannels: (StockSalesChannelRow | null)[] | null | undefined,
): boolean {
  const locationIds = new Set(
    (salesChannels ?? [])
      .flatMap((salesChannel) => salesChannel?.stock_locations ?? [])
      .map((location) => location?.id)
      .filter((id): id is string => Boolean(id)),
  );

  return (variants ?? []).some((variant) =>
    variantInStock(variant, locationIds),
  );
}

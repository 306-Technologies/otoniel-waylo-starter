type EntityDefaultFields = {
  properties: readonly string[]
  relations: readonly string[]
}

/**
 * Fields always requested for core entities, whatever columns are visible,
 * so cells, row links and adapters can rely on them.
 */
const ENTITY_DEFAULT_FIELDS: Record<string, EntityDefaultFields> = {
  orders: {
    properties: [
      "id",
      "status",
      "created_at",
      "email",
      "display_id",
      "payment_status",
      "fulfillment_status",
      "total",
      "currency_code",
    ],
    relations: ["*customer", "*sales_channel", "*shipping_address"],
  },
  products: {
    properties: ["id", "title", "handle", "status", "thumbnail"],
    relations: ["*collection", "*sales_channels", "variants.id"],
  },
  customers: {
    properties: [
      "id",
      "email",
      "first_name",
      "last_name",
      "created_at",
      "updated_at",
      "has_account",
    ],
    relations: ["*groups"],
  },
}

const FALLBACK_DEFAULT_FIELDS: EntityDefaultFields = {
  properties: ["id", "created_at", "updated_at"],
  relations: [],
}

export const getEntityDefaultFields = (entity: string) => {
  const config = ENTITY_DEFAULT_FIELDS[entity] ?? FALLBACK_DEFAULT_FIELDS

  return {
    properties: config.properties,
    relations: config.relations,
    formatted: [...config.properties, ...config.relations].join(","),
  }
}

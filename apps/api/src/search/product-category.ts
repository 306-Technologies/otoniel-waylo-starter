import {
  defineSearchIndex,
  graphConsume,
  graphSeed,
  search,
} from "@medusajs/framework/utils";

const CATEGORY_GRAPH_FIELDS = [
  "id",
  "name",
  "description",
  "handle",
  "parent_category_id",
  "is_active",
  "is_internal",
  "rank",
];

const categoryFields = search.define({
  id: search.keyword().filterable().retrievable(),
  name: search.text().searchable({ weight: 2 }).retrievable(),
  description: search.text().searchable({ weight: 1 }).retrievable(false),
  handle: search.keyword().retrievable(),
  parent_category_id: search.keyword().filterable().retrievable(),
  // Read by `/store/search` to hide inactive and internal categories.
  is_active: search.boolean().filterable().retrievable(false),
  is_internal: search.boolean().filterable().retrievable(false),
  rank: search.integer().sortable().retrievable(),
});

export default defineSearchIndex({
  name: "product_category",
  entity: "product_category",
  primary_key: "id",
  fields: categoryFields,
  events: [
    "product-category.created",
    "product-category.updated",
    "product-category.deleted",
  ],
  consume: graphConsume({ fields: CATEGORY_GRAPH_FIELDS }),
  seed: graphSeed({ fields: CATEGORY_GRAPH_FIELDS }),
});

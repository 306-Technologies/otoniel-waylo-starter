# plugins/product-attributes: merchant-defined product attributes

Owns the `productAttribute` module: `product_attribute`, `product_attribute_option` and `product_attribute_value`. Contract: the `Product Attributes` tag in `docs/specs/openapi/` (store and admin) and the `product-attribute.*` and `product.attribute-values-updated` events. Design: `docs/architecture.md` (`product-attributes`).

## Rules
- `handle` and `type` never change after create: the search facet is keyed by the handle, and stored values are typed by the type. Changing either means a new attribute.
- A value is checked against its attribute in `attributes/values.ts` (pure, unit-tested): text 1 to 1000 characters, finite numbers, booleans, option ids of that attribute (`select` one, `multi_select` 1 to 50). `plan-values.ts` checks the whole request before any write, so one bad value changes nothing.
- Values are product level. Variant values are not built.
- Deleting an option only soft-deletes it; values keep the id and every read (admin, store, search index) drops options that no longer exist. Deleting an attribute soft-deletes its options and values (cascade).
- Every write emits an event the product search index listens to (`apps/api/src/search/product.ts`): `product.attribute-values-updated` carries the product id, `product-attribute.updated|deleted` the attribute id, resolved to products in `resolve-product-ids.ts`. A new write path must emit one too, or the index goes stale.
- Only `is_filterable` attributes reach the index (`attribute_values`, `<handle>:<value>`), only `is_visible` ones reach `GET /store/products/:id/attribute-values`.

## Gotchas
- `product_id` is a plain column. The read-only link (`src/links`) is product to values, so `query.graph` reads `product.product_attribute_values.*`; there is no link the other way.
- A deleted product leaves its values behind. They are never read again (the store route 404s, the index drops the product) *(verify whether a cleanup subscriber is wanted)*.
- `/admin/products/:id/attribute-values` sits under the `products` access area; the attribute routes and settings page are `settings_product_attributes`.
- `/store/product-attributes*` is gated by `catalog-rules` like the other catalog routes; the specifications route is covered by `/store/products*`.

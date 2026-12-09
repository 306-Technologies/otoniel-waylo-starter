---
"@waylo-commerce/product-attributes": minor
"@waylo-commerce/access-control": minor
"@waylo-commerce/catalog-rules": patch
"@waylo-commerce/preset": minor
"@waylo-commerce/types": minor
---

Add the product attributes plugin: merchant-defined attributes (text, number, yes/no, single and multiple choice) with options, and per-product values. Merchants manage them under Settings > Product Attributes (`/admin/product-attributes`, in the new `settings_product_attributes` access area) and set values in an Attributes section on the product page (`GET|POST /admin/products/:id/attribute-values`, in the products area). The storefront reads visible values from `GET /store/products/:id/attribute-values` and filterable attributes from `GET /store/product-attributes`, which the catalog gate now covers. Filterable values are indexed on the product search index as `attribute_values` (`<handle>:<value>`) and kept current through the new `product-attribute.*` and `product.attribute-values-updated` events.

---
"@waylo-commerce/catalog-rules": minor
"@waylo-commerce/company": minor
"@waylo-commerce/approval": patch
"@waylo-commerce/preset": minor
"@waylo-commerce/types": minor
---

Add the catalog rules plugin with quantity rules: a minimum quantity and an increment per product variant, sold by the unit or by the case. Adding to the cart, changing a line's quantity and checkout refuse a quantity below the minimum (`quantity_below_minimum`) or off the increment (`quantity_not_in_increment`). Merchants set the rule on the variant page (`GET|POST|DELETE /admin/product-variants/:id/quantity-rule`, in the products access area); the storefront reads it from `GET /store/quantity-rules`. The company plugin now owns the add-to-cart and line item update hooks and runs checks other plugins register with `registerCartItemsCheck`; the approval lock moved onto it.

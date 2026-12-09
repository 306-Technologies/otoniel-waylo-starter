# plugins/saved-carts: saved and shared carts

Owns the `savedCart` module (`saved_cart`: `cart_id` unique, `customer_id`, `company_id`, `name`, `shared`). A saved cart is a pointer to a normal Medusa cart. Contract: the `Saved Carts` tag in `docs/specs/openapi/store.yaml`.

## Rules
- Who sees what is one pure function, `savedCartRole` (`saved-carts/access.ts`): the owner always; a colleague only while `shared` is true and they are an active employee of the company it was shared in. Anything else is 404.
- Sharing, and a colleague adding or copying, need `shop` in an active company (403 with the company plugin's codes). Only the owner renames, shares or deletes.
- Colleagues never check out the shared cart itself: `copy` adds its items to their own cart, so two buyers can't pay for one cart. The owner checks out by making `cart_id` their current cart (the storefront sets the cookie).
- `cart_id` is a plain column, not a link. Checked-out carts drop out of the list and are 404; their rows stay *(verify whether a cleanup job is wanted)*.
- Deleting is a soft delete of the row only; the cart itself is untouched.

# 0024: Quantity rules per variant, checked through one set of cart hooks

Status: proposed
Date: 2026-11-30

## Context
- Products can be sold by the unit or by the case, with a minimum quantity and an increment, enforced in the cart, the API and checkout (ADR 0007 left where they live as a kickoff decision).
- Medusa 2.22 has nothing that holds them. Its only unit of measure is `unit_of_measure` on inventory items: a label such as `kg`, with no minimum or step. Price list `min_quantity` sets a price tier, not an order limit.
- Medusa allows one handler per workflow hook ("Cannot define multiple hook handlers"). The approval plugin already held the `validate` hooks of `addToCartWorkflow` and `updateLineItemInCartWorkflow` for its cart lock, and the company plugin held `completeCartWorkflow.validate`.

## Decision
- **Model.** `@waylo-commerce/catalog-rules` owns `quantity_rule`: `variant_id` (unique among rows not deleted), `sold_by` (`unit`, `case`), `min_quantity` and `increment`. Quantities stay in units, as Medusa counts them; sold by the case, `increment` is the case size. `min_quantity` must be a multiple of `increment`, so a quantity is valid when it reaches the minimum and is a multiple of the increment.
- **Product rules.** `product_quantity_rule` (`product_id`, unique among rows not deleted, same fields) holds one rule for every variant of a product, so a product with hundreds of variants needs one rule plus the exceptions. A variant follows its own rule, else its product's. Each variant is still counted on its own under a product rule. The store route returns the rule each variant follows, with `source` (`variant`, `product`).
- **One rule across lines.** A cart's quantity of a variant is summed across its lines. Creating a cart with items, adding and updating check only the variants they touch; checkout checks every line; removing a line is always allowed.
- **Hook ownership.** The company plugin owns the `validate` hooks of `createCartWorkflow`, `addToCartWorkflow`, `updateLineItemInCartWorkflow` and `completeCartWorkflow`, and runs the checks other plugins register with `registerCartItemsCheck` (`@waylo-commerce/company/cart-checks`), the same registry pattern as the checkout and transfer checks. The approval lock and the quantity rules both register there. Item checks run inside Medusa's cart lock; at checkout they run for every cart, before the company rules.
- **Errors.** 400 with `quantity_below_minimum` or `quantity_not_in_increment` and a message naming the variant and the cart's quantity.
- **Reads.** `GET /store/quantity-rules?variant_id=` for published products, because Medusa's store product routes only accept their own field list. The storefront attaches each rule to its variant and steps quantity inputs by it; it never decides whether a quantity is allowed (ADR 0008).
- Quotes and draft orders the merchant edits aren't checked, so a merchant can make an exception for one deal.

Rejected:
- Copying one rule onto every variant in bulk: hundreds of rows that drift apart, and a later bulk change wipes out intended exceptions.
- One table with a nullable `variant_id` or `product_id`: `variant_id` is required in the existing contract, and two tables keep each unique index simple.
- Variant `metadata`: untyped, unvalidated, and any admin edit to metadata could break it.
- A module link from the variant: nothing reads the rule through the variant graph, and the store product routes wouldn't return it anyway.
- Each plugin owning its own cart hooks: impossible with one handler per hook, and the order between checks would depend on load order.
- Rounding a quantity up on the server (ADR 0007's `round_up` option): a cart that silently holds more than the buyer asked for is a surprise at checkout. Not built until someone asks for it.

## Consequences
- A plugin that needs to check cart contents registers with `registerCartItemsCheck`; it never adds these hooks itself. If the company plugin's `hooks/cart-items.ts` stops running the registry, the approval lock on adding and updating lines stops too; `store-approvals.spec.ts` covers it.
- A deleted variant leaves its rule behind. It is harmless, because the variant can't be added.
- The storefront rounds each input to the rule on its own, so a variant split across lines (lines with different notes) can't be entered as two partial quantities that only add up together.

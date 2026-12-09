import { registerCartItemsCheck } from "@waylo-commerce/company/cart-checks"
import { assertCartQuantityRules } from "../../quantity-rules/check-cart-items"

// The company plugin owns the add-to-cart, line item update and checkout
// hooks and runs this from each of them.
registerCartItemsCheck(assertCartQuantityRules)

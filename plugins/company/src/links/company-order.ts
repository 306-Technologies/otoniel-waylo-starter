import { defineLink } from "@medusajs/framework/utils"
import OrderModule from "@medusajs/medusa/order"
import CompanyModule from "../modules/company"

// A company has many orders, including draft orders created for quotes.
// Copied from the cart's company when the order is placed (ADR 0003).
export default defineLink(CompanyModule.linkable.company, {
  linkable: OrderModule.linkable.order,
  isList: true,
})

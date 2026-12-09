import { HttpTypes } from "@medusajs/types"
import { CurrentEmployee, QueryCompany } from "@/types"
import { CartB2BStatus } from "./approval"

export interface B2BCart extends Omit<HttpTypes.StoreCart, "promotions"> {
  completed_at?: string
  company: QueryCompany
  promotions?: HttpTypes.StorePromotion[]
  customer?: HttpTypes.StoreCustomer
  // Filled from GET /store/carts/:id/b2b-status by retrieveCart.
  b2b_status?: CartB2BStatus | null
}

export interface B2BOrder extends HttpTypes.StoreOrder {
  company: QueryCompany
}

export interface B2BCustomer extends HttpTypes.StoreCustomer {
  employee: CurrentEmployee | null
  orders?: HttpTypes.StoreOrder[]
  cart?: B2BCart[]
}

export type FilterType = string | string[] | { [key: string]: any }

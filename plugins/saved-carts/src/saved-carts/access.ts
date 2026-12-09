import type { MedusaContainer } from "@medusajs/framework/types"
import { MedusaError } from "@medusajs/framework/utils"
import { assertCompanyPermission, getCompanyMembership } from "@waylo-commerce/company/membership"
import type { CompanyMembership } from "@waylo-commerce/types"
import { SAVED_CART_MODULE } from "../modules/saved-cart"
import type SavedCartModuleService from "../modules/saved-cart/service"

export type SavedCartRow = Awaited<ReturnType<SavedCartModuleService["listSavedCarts"]>>[number]

export type SavedCartRole = "owner" | "colleague"

export type SavedCartAccess = { saved_cart: SavedCartRow; role: SavedCartRole; membership: CompanyMembership | null }

export const savedCartService = (container: MedusaContainer) =>
  container.resolve<SavedCartModuleService>(SAVED_CART_MODULE)

// Colleagues see a cart only while it is shared and they are active employees of the company it was shared in.
export function savedCartRole(
  savedCart: Pick<SavedCartRow, "customer_id" | "company_id" | "shared">,
  customerId: string,
  membership: Pick<CompanyMembership, "company_id" | "status"> | null
): SavedCartRole | null {
  if (savedCart.customer_id === customerId) {
    return "owner"
  }
  if (
    savedCart.shared &&
    savedCart.company_id &&
    membership?.status === "active" &&
    membership.company_id === savedCart.company_id
  ) {
    return "colleague"
  }
  return null
}

export function savedCartNotFound(id: string): MedusaError {
  return new MedusaError(MedusaError.Types.NOT_FOUND, `Saved cart with id ${id} was not found`)
}

export async function retrieveSavedCartAccess(
  container: MedusaContainer,
  id: string,
  customerId: string
): Promise<SavedCartAccess> {
  const [[savedCart], membership] = await Promise.all([
    savedCartService(container).listSavedCarts({ id }),
    getCompanyMembership(container, customerId),
  ])
  const role = savedCart ? savedCartRole(savedCart, customerId, membership) : null
  if (!savedCart || !role) {
    throw savedCartNotFound(id)
  }
  return { saved_cart: savedCart, role, membership }
}

// The owner can always add to their cart. A colleague needs `shop` in an active company, as for any purchase.
export function assertCanShop(access: SavedCartAccess): void {
  if (access.role === "colleague") {
    assertCompanyPermission(access.membership, { permission: "shop", requireActiveCompany: true })
  }
}

export function assertOwner(access: SavedCartAccess): void {
  if (access.role !== "owner") {
    throw savedCartNotFound(access.saved_cart.id)
  }
}

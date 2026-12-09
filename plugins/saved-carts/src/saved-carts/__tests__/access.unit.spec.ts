jest.mock("@waylo-commerce/company/membership", () => ({
  assertCompanyPermission: jest.fn(),
  getCompanyMembership: jest.fn(),
}))

import { savedCartRole } from "../access"

const savedCart = { customer_id: "cus_owner", company_id: "comp_1", shared: true }
const colleague = { company_id: "comp_1", status: "active" as const }

describe("savedCartRole", () => {
  it("gives the owner access whether or not the cart is shared", () => {
    expect(savedCartRole({ ...savedCart, shared: false }, "cus_owner", null)).toBe("owner")
  })

  it("lets an active colleague in the same company see a shared cart", () => {
    expect(savedCartRole(savedCart, "cus_other", colleague)).toBe("colleague")
  })

  it("hides an unshared cart from colleagues", () => {
    expect(savedCartRole({ ...savedCart, shared: false }, "cus_other", colleague)).toBeNull()
  })

  it("hides a shared cart from another company and from inactive employees", () => {
    expect(savedCartRole(savedCart, "cus_other", { ...colleague, company_id: "comp_2" })).toBeNull()
    expect(savedCartRole(savedCart, "cus_other", { ...colleague, status: "invited" })).toBeNull()
    expect(savedCartRole(savedCart, "cus_other", null)).toBeNull()
  })
})

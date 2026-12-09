import type { CompanyMembership } from "@waylo-commerce/types"
import { canSeeOrderInvoice } from "../invoice-visibility"

const membership = (overrides: Partial<CompanyMembership> = {}): CompanyMembership => ({
  company_id: "comp_1",
  employee_id: "emp_1",
  role: "viewer",
  status: "active",
  company_status: "active",
  permissions: ["view_company_orders"],
  ...overrides,
})

describe("canSeeOrderInvoice", () => {
  it("shows the customer's own order, with or without a company", () => {
    expect(canSeeOrderInvoice({ customer_id: "cus_1", company_id: null }, "cus_1", null)).toBe(true)
  })

  it("hides another customer's order from a customer without a company", () => {
    expect(canSeeOrderInvoice({ customer_id: "cus_2", company_id: null }, "cus_1", null)).toBe(false)
  })

  it("shows a colleague's order with view_company_orders", () => {
    expect(canSeeOrderInvoice({ customer_id: "cus_2", company_id: "comp_1" }, "cus_1", membership())).toBe(true)
  })

  it("hides a colleague's order without view_company_orders", () => {
    expect(
      canSeeOrderInvoice({ customer_id: "cus_2", company_id: "comp_1" }, "cus_1", membership({ permissions: ["shop"] }))
    ).toBe(false)
  })

  it("hides another company's order", () => {
    expect(canSeeOrderInvoice({ customer_id: "cus_2", company_id: "comp_2" }, "cus_1", membership())).toBe(false)
  })

  it("hides company orders from an employee who isn't active", () => {
    expect(
      canSeeOrderInvoice({ customer_id: "cus_2", company_id: "comp_1" }, "cus_1", membership({ status: "invited" }))
    ).toBe(false)
  })
})

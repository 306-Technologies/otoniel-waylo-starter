import type { CompanyMembership } from "@waylo-commerce/types"
import { canSeeQuote, visibleQuoteFilters } from "../quote-visibility"

const membership = (
  permissions: CompanyMembership["permissions"]
): CompanyMembership => ({
  company_id: "comp_1",
  employee_id: "emp_1",
  role: "buyer",
  status: "active",
  company_status: "active",
  permissions,
})

describe("canSeeQuote", () => {
  it("lets buyers see their own quotes", () => {
    expect(
      canSeeQuote(membership(["shop"]), "cus_1", {
        company_id: "comp_1",
        customer_id: "cus_1",
      })
    ).toBe(true)
  })

  it("hides a colleague's quote without view_company_quotes", () => {
    expect(
      canSeeQuote(membership(["shop"]), "cus_1", {
        company_id: "comp_1",
        customer_id: "cus_2",
      })
    ).toBe(false)
  })

  it("shows a colleague's quote with view_company_quotes", () => {
    expect(
      canSeeQuote(membership(["view_company_quotes"]), "cus_1", {
        company_id: "comp_1",
        customer_id: "cus_2",
      })
    ).toBe(true)
  })

  it("never shows another company's quote", () => {
    expect(
      canSeeQuote(membership(["view_company_quotes"]), "cus_1", {
        company_id: "comp_2",
        customer_id: "cus_1",
      })
    ).toBe(false)
  })
})

describe("visibleQuoteFilters", () => {
  it("limits buyers to their own quotes", () => {
    expect(visibleQuoteFilters(membership(["shop"]), "cus_1")).toEqual({
      company_id: "comp_1",
      customer_id: "cus_1",
    })
  })

  it("widens to the company with view_company_quotes", () => {
    expect(
      visibleQuoteFilters(membership(["view_company_quotes"]), "cus_1")
    ).toEqual({ company_id: "comp_1" })
  })
})

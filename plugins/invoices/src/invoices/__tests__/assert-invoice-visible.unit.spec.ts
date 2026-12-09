import { asValue } from "@medusajs/framework/awilix"
import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, createMedusaContainer } from "@medusajs/framework/utils"
import type { CompanyMembership } from "@waylo-commerce/types"
import { assertInvoiceVisible } from "../assert-invoice-visible"

const getCompanyMembership = jest.fn<Promise<CompanyMembership | null>, [MedusaContainer, string]>()

jest.mock("@waylo-commerce/company/membership", () => ({
  getCompanyMembership: (container: MedusaContainer, customerId: string) => getCompanyMembership(container, customerId),
}))

type OrderRow = { id: string; customer_id: string | null; company: { id: string } | null }

const containerWith = (orders: OrderRow[]): MedusaContainer => {
  const container = createMedusaContainer()
  container.register({
    [ContainerRegistrationKeys.QUERY]: asValue({ graph: async () => ({ data: orders }) }),
  })
  return container
}

const order: OrderRow = { id: "order_1", customer_id: "cus_owner", company: { id: "comp_1" } }

const colleague = (permissions: CompanyMembership["permissions"]): CompanyMembership => ({
  company_id: "comp_1",
  employee_id: "emp_2",
  role: "viewer",
  status: "active",
  company_status: "active",
  permissions,
})

describe("assertInvoiceVisible", () => {
  beforeEach(() => getCompanyMembership.mockReset())

  it("lets the customer who placed the order through without loading a membership", async () => {
    await expect(assertInvoiceVisible(containerWith([order]), "order_1", "cus_owner")).resolves.toBeUndefined()
    expect(getCompanyMembership).not.toHaveBeenCalled()
  })

  it("lets a colleague with view_company_orders through", async () => {
    getCompanyMembership.mockResolvedValue(colleague(["view_company_orders"]))
    await expect(assertInvoiceVisible(containerWith([order]), "order_1", "cus_other")).resolves.toBeUndefined()
  })

  it("answers 404 to a colleague without view_company_orders", async () => {
    getCompanyMembership.mockResolvedValue(colleague(["shop"]))
    await expect(assertInvoiceVisible(containerWith([order]), "order_1", "cus_other")).rejects.toMatchObject({
      type: "not_found",
    })
  })

  it("answers 404 to another customer", async () => {
    getCompanyMembership.mockResolvedValue(null)
    await expect(assertInvoiceVisible(containerWith([order]), "order_1", "cus_other")).rejects.toMatchObject({
      type: "not_found",
    })
  })

  it("answers 404 for a missing order", async () => {
    await expect(assertInvoiceVisible(containerWith([]), "order_9", "cus_owner")).rejects.toMatchObject({
      type: "not_found",
    })
  })
})

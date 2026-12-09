import type { ICustomerModuleService } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { deleteUsersWorkflow } from "@medusajs/medusa/core-flows"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { createAdminHeaders } from "../helpers/admin-headers"
import { createCheckoutFixture } from "../helpers/checkout-fixture"

jest.setTimeout(60 * 1000)

type ErrorResponse = { status: number; data: { code?: string; message: string } }
type DraftOrder = {
  id: string
  company_id: string
  customer_id: string
  sales_rep_id: string
  email: string
  currency_code: string
}
type PreviewItem = { variant_id: string; unit_price: number }

medusaIntegrationTestRunner({
  env: {},
  testSuite: ({ api, getContainer }) => {
    let headers: Record<string, string>
    let userId: string
    let companyId: string
    let customerId: string
    let employeeId: string
    let fixture: Awaited<ReturnType<typeof createCheckoutFixture>>

    beforeEach(async () => {
      const container = getContainer()
      headers = await createAdminHeaders(container)
      userId = (await api.get("/admin/users/me", { headers })).data.user.id
      fixture = await createCheckoutFixture(container)

      const company = (
        await api.post(
          "/admin/companies",
          { name: "Northwind Supply", email: "buying@northwind.example" },
          { headers },
        )
      ).data.company
      companyId = company.id

      customerId = await createCustomer("jo@northwind.example")
      employeeId = (
        await api.post(
          `/admin/companies/${companyId}/employees`,
          { customer_id: customerId, role: "buyer" },
          { headers },
        )
      ).data.employee.id
      await api.post(
        "/admin/price-lists",
        {
          title: "Northwind prices",
          description: "Contract prices",
          type: "override",
          status: "active",
          rules: { "customer.groups.id": [company.customer_group_id] },
          prices: [
            { variant_id: fixture.variantId, amount: 7, currency_code: "usd" },
          ],
        },
        { headers },
      )
      await api.post(
        `/admin/companies/${companyId}/addresses`,
        {
          type: "shipping",
          is_default: true,
          address_1: "100 Dock Road",
          city: "Columbus",
          country_code: "us",
        },
        { headers },
      )
    })

    async function createCustomer(email: string): Promise<string> {
      const customers = getContainer().resolve<ICustomerModuleService>(
        Modules.CUSTOMER,
      )
      const customer = await customers.createCustomers({ email })
      return customer.id
    }

    const fail = (request: Promise<unknown>) =>
      request.then(
        () => {
          throw new Error("expected the request to fail")
        },
        (error: { response: ErrorResponse }) => error.response,
      )

    const startOrder = (customer = customerId) =>
      api.post(
        `/admin/companies/${companyId}/draft-orders`,
        { customer_id: customer, region_id: fixture.regionId },
        { headers },
      )

    async function salesRepOf(orderId: string): Promise<string | undefined> {
      const query = getContainer().resolve(ContainerRegistrationKeys.QUERY)
      const { data } = await query.graph({
        entity: "sales_rep_order",
        fields: ["user_id"],
        filters: { order_id: orderId },
      })
      const rows: { user_id: string }[] = data
      return rows[0]?.user_id
    }

    const assignSelf = () =>
      api.post(
        `/admin/companies/${companyId}/sales-reps`,
        { user_id: userId },
        { headers },
      )

    it("refuses a user who isn't the company's sales rep", async () => {
      const response = await fail(startOrder())

      expect(response.status).toBe(403)
      expect(response.data.code).toBe("not_sales_rep")
    })

    it("refuses a body without a region or with a client-chosen rep", async () => {
      await assignSelf()
      const noRegion = await fail(
        api.post(
          `/admin/companies/${companyId}/draft-orders`,
          { customer_id: customerId },
          { headers },
        ),
      )
      const chosenRep = await fail(
        api.post(
          `/admin/companies/${companyId}/draft-orders`,
          { customer_id: customerId, region_id: fixture.regionId, sales_rep_id: "user_other" },
          { headers },
        ),
      )

      expect([noRegion.status, chosenRep.status]).toEqual([400, 400])
    })

    it("refuses a customer who isn't an employee", async () => {
      await assignSelf()
      const outsider = await createCustomer("someone@elsewhere.example")

      const response = await fail(startOrder(outsider))

      expect(response.status).toBe(400)
      expect(response.data.code).toBe("not_an_employee")
    })

    it("refuses a secret API key", async () => {
      await assignSelf()
      const created = await api.post(
        "/admin/api-keys",
        { title: "Integration", type: "secret" },
        { headers },
      )
      const key = { authorization: `Basic ${created.data.api_key.token}` }

      const response = await fail(
        api.post(
          `/admin/companies/${companyId}/draft-orders`,
          { customer_id: customerId, region_id: fixture.regionId },
          { headers: key },
        ),
      )

      expect(response.status).toBe(403)
      expect(response.data.code).toBe("not_sales_rep")
    })

    it("refuses a buyer with no email", async () => {
      await assignSelf()
      await getContainer()
        .resolve<ICustomerModuleService>(Modules.CUSTOMER)
        .updateCustomers(customerId, { email: null })

      const response = await fail(startOrder())

      expect(response.status).toBe(400)
      expect(response.data.code).toBe("customer_email_required")
    })

    it("refuses a suspended company", async () => {
      await assignSelf()
      await api.post(
        `/admin/companies/${companyId}`,
        { status: "suspended" },
        { headers },
      )

      const response = await fail(startOrder())

      expect(response.status).toBe(400)
      expect(response.data.code).toBe("company_not_active")
    })

    it("refuses a removed employee", async () => {
      await assignSelf()
      await api.delete(
        `/admin/companies/${companyId}/employees/${employeeId}`,
        { headers },
      )

      const response = await fail(startOrder())

      expect(response.status).toBe(400)
      expect(response.data.code).toBe("not_an_employee")
    })

    it("starts a draft order linked to the company and the rep, at the company's prices", async () => {
      await assignSelf()

      const response = await startOrder()
      const draftOrder: DraftOrder = response.data.draft_order

      expect(response.status).toBe(201)
      expect(draftOrder).toMatchObject({
        company_id: companyId,
        customer_id: customerId,
        sales_rep_id: userId,
        email: "jo@northwind.example",
        currency_code: "usd",
      })

      const query = getContainer().resolve(ContainerRegistrationKeys.QUERY)
      const {
        data: [order],
      } = await query.graph({
        entity: "order",
        fields: ["is_draft_order", "company.id", "shipping_address.address_1"],
        filters: { id: draftOrder.id },
      })

      expect(order).toMatchObject({
        is_draft_order: true,
        company: { id: companyId },
        shipping_address: { address_1: "100 Dock Road" },
      })

      expect(await salesRepOf(draftOrder.id)).toBe(userId)

      await api.post(`/admin/draft-orders/${draftOrder.id}/edit`, {}, { headers })
      const edited = await api.post(
        `/admin/draft-orders/${draftOrder.id}/edit/items`,
        { items: [{ variant_id: fixture.variantId, quantity: 1 }] },
        { headers },
      )
      const items: PreviewItem[] = edited.data.draft_order_preview.items

      expect(items[0]?.unit_price).toBe(7)
    })

    it("keeps the rep on the order after the rep's user is deleted", async () => {
      await assignSelf()
      const draftOrder: DraftOrder = (await startOrder()).data.draft_order

      await deleteUsersWorkflow(getContainer()).run({ input: { ids: [userId] } })

      expect(await salesRepOf(draftOrder.id)).toBe(userId)
    })
  },
})

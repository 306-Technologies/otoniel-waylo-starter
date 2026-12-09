import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { createAdminHeaders } from "../helpers/admin-headers"
import { checkout, createCart, createCheckoutFixture } from "../helpers/checkout-fixture"
import { signUpCustomer } from "../helpers/customer-auth"

jest.setTimeout(60 * 1000)

type Fixture = Awaited<ReturnType<typeof createCheckoutFixture>>
type Invoice = { id: string; order_id: string; number: string; display_number: number; status: string }
type ErrorResponse = { status: number; data: { message: string } }

const statusOf = async (request: Promise<unknown>): Promise<number> => {
  try {
    await request
    return 200
  } catch (error) {
    const response = (error as { response?: ErrorResponse }).response
    if (!response) {
      throw error
    }
    return response.status
  }
}

medusaIntegrationTestRunner({
  env: {},
  testSuite: ({ api, getContainer }) => {
    let fixture: Fixture
    let adminHeaders: Record<string, string>
    let emailCount = 0

    beforeEach(async () => {
      fixture = await createCheckoutFixture(getContainer())
      adminHeaders = await createAdminHeaders(getContainer())
    })

    const customer = () => signUpCustomer(api, fixture.publishableKey, `invoice-${++emailCount}@example.test`)

    const placeOrder = async (headers: Record<string, string>) => {
      const cartId = await createCart(api, fixture, headers, { metadata: { po_number: "PO-1" } })
      const result = await checkout(api, cartId, headers)
      if (result.type !== "order") {
        throw new Error(result.error.message)
      }
      return result.order.id
    }

    const invoiceOf = async (orderId: string): Promise<Invoice | null> => {
      const response = await api.get(`/admin/orders/${orderId}/invoice`, { headers: adminHeaders })
      return response.data.invoice
    }

    const waitForInvoice = async (orderId: string): Promise<Invoice> => {
      for (let attempt = 0; attempt < 50; attempt++) {
        const invoice = await invoiceOf(orderId)
        if (invoice) {
          return invoice
        }
        await new Promise((resolve) => setTimeout(resolve, 200))
      }
      throw new Error(`Order ${orderId} got no invoice`)
    }

    it("issues sequential invoices when orders are placed and keeps the number on regenerate", async () => {
      const buyer = await customer()
      const first = await waitForInvoice(await placeOrder(buyer.headers))
      const second = await waitForInvoice(await placeOrder(buyer.headers))

      expect(first).toMatchObject({ number: "INV-000001", display_number: 1, status: "latest" })
      expect(second).toMatchObject({ number: "INV-000002", display_number: 2 })

      const regenerated = await api.post(`/admin/orders/${first.order_id}/invoice`, {}, { headers: adminHeaders })
      expect(regenerated.status).toBe(200)
      expect(regenerated.data.invoice).toMatchObject({ id: first.id, number: "INV-000001" })

      const pdf = await api.get(`/admin/orders/${first.order_id}/invoice/pdf`, {
        headers: adminHeaders,
        responseType: "arraybuffer",
      })
      expect(pdf.headers["content-type"]).toContain("application/pdf")
      expect(pdf.headers["content-disposition"]).toBe('attachment; filename="INV-000001.pdf"')
      expect(Buffer.from(pdf.data).subarray(0, 5).toString()).toBe("%PDF-")
    })

    it("starts from the configured next number and refuses to go back", async () => {
      const settings = await api.post(
        "/admin/invoice-settings",
        { company_name: "Seller Co.", number_prefix: "WC-", next_number: 100 },
        { headers: adminHeaders }
      )
      expect(settings.data.invoice_settings).toMatchObject({ company_name: "Seller Co.", next_number: 100 })

      const buyer = await customer()
      const invoice = await waitForInvoice(await placeOrder(buyer.headers))
      expect(invoice.number).toBe("WC-000100")

      expect(
        await statusOf(api.post("/admin/invoice-settings", { next_number: 100 }, { headers: adminHeaders }))
      ).toBe(400)
      const current = await api.get("/admin/invoice-settings", { headers: adminHeaders })
      expect(current.data.invoice_settings.next_number).toBe(101)
    })

    it("shows buyers their own invoice and hides it from other customers", async () => {
      const owner = await customer()
      const stranger = await customer()
      const orderId = await placeOrder(owner.headers)
      const invoice = await waitForInvoice(orderId)

      const own = await api.get(`/store/orders/${orderId}/invoice`, { headers: owner.headers })
      expect(own.data.invoice).toMatchObject({ id: invoice.id, number: invoice.number })
      const pdf = await api.get(`/store/orders/${orderId}/invoice/pdf`, {
        headers: owner.headers,
        responseType: "arraybuffer",
      })
      expect(Buffer.from(pdf.data).subarray(0, 5).toString()).toBe("%PDF-")

      expect(await statusOf(api.get(`/store/orders/${orderId}/invoice`, { headers: stranger.headers }))).toBe(404)
      expect(await statusOf(api.get(`/store/orders/${orderId}/invoice/pdf`, { headers: stranger.headers }))).toBe(404)
      expect(
        await statusOf(
          api.get(`/store/orders/${orderId}/invoice`, { headers: { "x-publishable-api-key": fixture.publishableKey } })
        )
      ).toBe(401)
    })

    it("shows a company's invoices to colleagues with view_company_orders only", async () => {
      const companyWith = async (name: string) => {
        const response = await api.post(
          "/admin/companies",
          { name, email: `${name.toLowerCase()}@example.test`, currency_code: "usd" },
          { headers: adminHeaders }
        )
        return response.data.company.id as string
      }
      const employee = async (companyId: string, role: string) => {
        const person = await customer()
        await api.post(
          `/admin/companies/${companyId}/employees`,
          { customer_id: person.customerId, role },
          { headers: adminHeaders }
        )
        return person
      }

      const northwind = await companyWith("Northwind")
      const contoso = await companyWith("Contoso")
      const owner = await employee(northwind, "buyer")
      const viewer = await employee(northwind, "viewer")
      const colleagueBuyer = await employee(northwind, "buyer")
      const outsider = await employee(contoso, "admin")

      const orderId = await placeOrder(owner.headers)
      await waitForInvoice(orderId)

      expect(await statusOf(api.get(`/store/orders/${orderId}/invoice`, { headers: viewer.headers }))).toBe(200)
      expect(await statusOf(api.get(`/store/orders/${orderId}/invoice`, { headers: colleagueBuyer.headers }))).toBe(404)
      expect(await statusOf(api.get(`/store/orders/${orderId}/invoice`, { headers: outsider.headers }))).toBe(404)
    })
  },
})

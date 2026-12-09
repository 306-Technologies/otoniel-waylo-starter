import { PaymentSessionStatus } from "@medusajs/framework/utils"
import InvoicePaymentProviderService from "../service"

describe("InvoicePaymentProviderService", () => {
  const provider = new InvoicePaymentProviderService({}, {})

  it("registers as pp_invoice_<id>", () => {
    expect(InvoicePaymentProviderService.identifier).toBe("invoice")
  })

  it("starts a pending session with its own reference", async () => {
    const session = await provider.initiatePayment({
      amount: 100,
      currency_code: "usd",
    })

    expect(session.status).toBe(PaymentSessionStatus.PENDING)
    expect(session.id).toMatch(/^inv_/)
  })

  it("authorizes without capturing", async () => {
    const result = await provider.authorizePayment({ data: { po: "1" } })

    expect(result).toEqual({
      status: PaymentSessionStatus.AUTHORIZED,
      data: { po: "1" },
    })
  })
})

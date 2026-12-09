import { moduleIntegrationTestRunner } from "@medusajs/test-utils"
import { QUOTE_MODULE } from ".."
import { Quote, QuoteMessage } from "../models"
import type QuoteModuleService from "../service"

jest.setTimeout(60 * 1000)

moduleIntegrationTestRunner<QuoteModuleService>({
  moduleName: QUOTE_MODULE,
  moduleModels: [Quote, QuoteMessage],
  resolve: "./src/modules/quote",
  testSuite: ({ service }) => {
    const createQuote = (cartId: string, draftOrderId: string) =>
      service.createQuotes({
        company_id: "comp_a",
        customer_id: "cus_a",
        cart_id: cartId,
        draft_order_id: draftOrderId,
        order_change_id: "ordch_a",
      })

    describe("QuoteModuleService", () => {
      it("creates a quote waiting for the merchant, with no expiry", async () => {
        const quote = await createQuote("cart_a", "order_a")

        expect(quote.status).toBe("pending_merchant")
        expect(quote.expires_at).toBeNull()
        expect(quote.accepted_at).toBeNull()
      })

      it("allows one quote per cart", async () => {
        await createQuote("cart_a", "order_a")

        await expect(createQuote("cart_a", "order_b")).rejects.toThrow()
      })

      it("allows one quote per draft order", async () => {
        await createQuote("cart_a", "order_a")

        await expect(createQuote("cart_b", "order_a")).rejects.toThrow()
      })

      it("keeps messages on their quote and deletes them with it", async () => {
        const quote = await createQuote("cart_a", "order_a")
        await service.createQuoteMessages({
          quote_id: quote.id,
          text: "Is there a volume price?",
          customer_id: "cus_a",
          item_id: "ordli_a",
        })

        const [stored] = await service.listQuotes(
          { id: quote.id },
          { relations: ["messages"] }
        )
        expect(stored?.messages.map((m) => m.text)).toEqual([
          "Is there a volume price?",
        ])

        await service.deleteQuotes(quote.id)
        expect(await service.listQuoteMessages({ quote_id: quote.id })).toEqual([])
      })
    })
  },
})

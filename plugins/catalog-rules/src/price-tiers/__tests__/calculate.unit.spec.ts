import { asValue } from "@medusajs/framework/awilix"
import { ContainerRegistrationKeys, createMedusaContainer, Modules } from "@medusajs/framework/utils"
import { listProductPriceTiers } from "../calculate"

type GraphInput = { entity: string; filters: Record<string, unknown>; context?: { calculated_price: { quantity: number } } }

// Variant A: base 10, 8 from 10 units, 7 from 50. Variant B has only a base price.
const amountAt = (variantId: string, quantity: number) =>
  variantId === "variant_a" ? (quantity >= 50 ? 7 : quantity >= 10 ? 8 : 10) : 5

const makeContainer = ({ inChannel = true } = {}) => {
  const graph = jest.fn(async ({ entity, filters, context }: GraphInput) => {
    switch (entity) {
      case "product":
        return { data: [{ id: "prod_1", variants: [{ id: "variant_a" }, { id: "variant_b" }] }] }
      case "product_sales_channel":
        return { data: inChannel ? [{ product_id: "prod_1" }] : [] }
      case "region":
        return { data: [{ id: "reg_1", currency_code: "eur" }] }
      case "customer":
        return { data: [{ groups: [{ id: "cgrp_1" }] }] }
      case "product_variant_price_set":
        return {
          data: [
            { variant_id: "variant_a", price_set_id: "pset_a" },
            { variant_id: "variant_b", price_set_id: "pset_b" },
          ],
        }
      case "variant": {
        const ids = filters.id as string[]
        const quantity = context?.calculated_price.quantity ?? 1
        return {
          data: ids.map((id) => ({ id, calculated_price: { calculated_amount: amountAt(id, quantity) } })),
        }
      }
      default:
        throw new Error(`unexpected ${entity}`)
    }
  })
  const listPrices = jest.fn(async () => [
    { id: "p1", price_set_id: "pset_a", min_quantity: null, max_quantity: null },
    { id: "p2", price_set_id: "pset_a", min_quantity: 10, max_quantity: 49 },
    { id: "p3", price_set_id: "pset_a", min_quantity: 50, max_quantity: null },
    { id: "p4", price_set_id: "pset_b", min_quantity: null, max_quantity: null },
  ])
  const container = createMedusaContainer()
  container.register({
    [ContainerRegistrationKeys.QUERY]: asValue({ graph }),
    [Modules.PRICING]: asValue({ listPrices }),
  })
  return { container, graph }
}

const input = { product_id: "prod_1", region_id: "reg_1", sales_channel_ids: ["sc_1"], customer_id: null }

describe("listProductPriceTiers", () => {
  it("prices each breakpoint and leaves out variants with one price", async () => {
    const { container } = makeContainer()
    expect(await listProductPriceTiers(container, input)).toEqual([
      { variant_id: "variant_a", currency_code: "eur", min_quantity: 1, max_quantity: 9, amount: 10 },
      { variant_id: "variant_a", currency_code: "eur", min_quantity: 10, max_quantity: 49, amount: 8 },
      { variant_id: "variant_a", currency_code: "eur", min_quantity: 50, max_quantity: null, amount: 7 },
    ])
  })

  it("prices with the region and the customer's groups", async () => {
    const { container, graph } = makeContainer()
    await listProductPriceTiers(container, { ...input, customer_id: "cus_1" })
    const priced = graph.mock.calls.map(([call]) => call).filter((call) => call.entity === "variant")
    expect(priced.map((call) => call.context?.calculated_price)).toContainEqual(
      expect.objectContaining({
        region_id: "reg_1",
        currency_code: "eur",
        customer: { groups: [{ id: "cgrp_1" }] },
        quantity: 10,
      })
    )
  })

  it("is not found outside the key's sales channels", async () => {
    const { container } = makeContainer({ inChannel: false })
    await expect(listProductPriceTiers(container, input)).rejects.toThrow("Product with id prod_1 was not found")
    await expect(listProductPriceTiers(container, { ...input, sales_channel_ids: [] })).rejects.toThrow(
      "was not found"
    )
  })
})

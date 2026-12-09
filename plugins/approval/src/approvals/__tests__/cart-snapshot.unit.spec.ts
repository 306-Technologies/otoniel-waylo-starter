import { cartSnapshotHash, type SnapshotCart } from "../cart-snapshot"

const cart: SnapshotCart = {
  id: "cart_1",
  customer_id: "cus_1",
  email: "sam@northwind.example",
  shipping_address: {
    first_name: "Sam",
    address_1: "1 Dock Road",
    city: "Leeds",
    postal_code: "LS1 1AA",
    country_code: "gb",
  },
  currency_code: "eur",
  total: 30,
  items: [
    { variant_id: "variant_a", quantity: 1, unit_price: 10 },
    { variant_id: "variant_b", quantity: 2, unit_price: 10 },
  ],
  promotions: [{ code: "SPRING" }],
  shipping_methods: [{ shipping_option_id: "so_1", amount: 0 }],
}

describe("cartSnapshotHash", () => {
  it("is stable across line order and number formats", () => {
    expect(
      cartSnapshotHash({
        ...cart,
        total: "30",
        items: [...cart.items].reverse(),
      })
    ).toBe(cartSnapshotHash(cart))
  })

  it.each([
    ["the quantity", { items: [{ ...cart.items[0], quantity: 2 }, cart.items[1]] }],
    ["a unit price", { items: [{ ...cart.items[0], unit_price: 9 }, cart.items[1]] }],
    ["a line", { items: [cart.items[0]] }],
    ["the customer", { customer_id: "cus_2" }],
    ["the email", { email: "other@example.test" }],
    ["the billing address", { billing_address: { address_1: "2 Bill St" } }],
    [
      "the delivery address",
      { shipping_address: { ...cart.shipping_address, address_1: "9 Other St" } },
    ],
    ["a promotion", { promotions: [] }],
    ["the shipping", { shipping_methods: [{ shipping_option_id: "so_2", amount: 5 }] }],
    ["the total", { total: 31 }],
  ] satisfies [string, Partial<SnapshotCart>][])(
    "changes when %s changes",
    (_case, change) => {
      expect(cartSnapshotHash({ ...cart, ...change })).not.toBe(
        cartSnapshotHash(cart)
      )
    }
  )
})

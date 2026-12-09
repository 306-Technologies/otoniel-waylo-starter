import { cartAccess, catalogAccess, isApprovedBuyer, isOrderingOff, mentionsIndexedPrice, withoutPrices } from "../access"

describe("isApprovedBuyer", () => {
  it("opens the catalog to an active employee of an active company", () => {
    expect(isApprovedBuyer({ status: "active", company_status: "active" })).toBe(true)
  })

  it("treats accounts without an approved membership as guests", () => {
    expect(isApprovedBuyer(null)).toBe(false)
    expect(isApprovedBuyer({ status: "invited", company_status: "active" })).toBe(false)
    expect(isApprovedBuyer({ status: "active", company_status: "pending" })).toBe(false)
    expect(isApprovedBuyer({ status: "active", company_status: "suspended" })).toBe(false)
  })
})

describe("catalogAccess", () => {
  it("lets everyone see everything in a public catalog", () => {
    expect(catalogAccess("public", false)).toBe("full")
    expect(catalogAccess("public", true)).toBe("full")
  })

  it("hides prices from guests when prices need a login", () => {
    expect(catalogAccess("login_to_see_prices", false)).toBe("no_prices")
    expect(catalogAccess("login_to_see_prices", true)).toBe("full")
  })

  it("asks guests to sign in when the catalog needs a login", () => {
    expect(catalogAccess("login_to_view", false)).toBe("sign_in")
    expect(catalogAccess("login_to_view", true)).toBe("full")
  })
})

describe("cartAccess", () => {
  it("asks guests to sign in for a cart whenever the catalog is gated", () => {
    expect(cartAccess("public", false)).toBe("full")
    expect(cartAccess("login_to_see_prices", false)).toBe("sign_in")
    expect(cartAccess("login_to_view", false)).toBe("sign_in")
    expect(cartAccess("login_to_see_prices", true)).toBe("full")
  })
})

describe("isOrderingOff", () => {
  it("turns ordering off only in catalog-only mode", () => {
    expect(isOrderingOff("catalog_only")).toBe(true)
    expect(isOrderingOff("commerce")).toBe(false)
  })
})

describe("withoutPrices", () => {
  it("removes calculated prices from products at any depth", () => {
    const created = new Date("2026-01-01T00:00:00Z")
    const body = {
      products: [
        {
          id: "prod_1",
          created_at: created,
          variants: [{ id: "variant_1", calculated_price: { calculated_amount: 10 }, prices: [{ amount: 10 }] }],
        },
      ],
      count: 1,
    }

    expect(withoutPrices(body)).toEqual({
      products: [{ id: "prod_1", created_at: created, variants: [{ id: "variant_1" }] }],
      count: 1,
    })
  })

  it("removes indexed prices and price facets from search results", () => {
    const body = {
      results: [
        {
          hits: [{ document: { id: "prod_1", title: "Gloves", min_price_eur: 4, max_price_usd: 6, on_sale_eur: true } }],
          facet_counts: [
            { field_name: "category", counts: [{ value: "Safety", count: 1 }] },
            { field_name: "min_price_eur", stats: { min: 4, max: 4 } },
          ],
        },
      ],
    }

    expect(withoutPrices(body)).toEqual({
      results: [
        {
          hits: [{ document: { id: "prod_1", title: "Gloves" } }],
          facet_counts: [{ field_name: "category", counts: [{ value: "Safety", count: 1 }] }],
        },
      ],
    })
  })

  it("removes a product's volume prices", () => {
    expect(
      withoutPrices({
        price_tiers: [{ variant_id: "variant_1", currency_code: "eur", min_quantity: 10, max_quantity: null, amount: 8 }],
      })
    ).toEqual({})
  })

  it("leaves bodies without prices unchanged", () => {
    expect(withoutPrices({ product_categories: [{ id: "pcat_1", name: "Safety" }] })).toEqual({
      product_categories: [{ id: "pcat_1", name: "Safety" }],
    })
    expect(withoutPrices(null)).toBeNull()
  })
})

describe("mentionsIndexedPrice", () => {
  it("spots a price filter or sort in a search body", () => {
    expect(mentionsIndexedPrice({ entity: "product", filters: { min_price_eur: { $lte: 5 } } })).toBe(true)
    expect(mentionsIndexedPrice({ entity: "product", sort: ["max_price_usd:desc"] })).toBe(true)
  })

  it("lets other searches through", () => {
    expect(mentionsIndexedPrice({ entity: "product", q: "gloves", filters: { category: "Safety" } })).toBe(false)
    expect(mentionsIndexedPrice({ entity: "product", q: "min_price" })).toBe(false)
    expect(mentionsIndexedPrice(undefined)).toBe(false)
  })
})

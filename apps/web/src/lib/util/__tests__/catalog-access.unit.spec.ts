import { describe, expect, it } from "vitest"

import { FULL_CATALOG_ACCESS, catalogAccess } from "../catalog-access"

const settings = (
  visibility: "public" | "login_to_see_prices" | "login_to_view",
  mode: "commerce" | "catalog_only" = "commerce"
) => ({
  "quote.enabled": true,
  "catalog.visibility": visibility,
  "catalog.mode": mode,
})

describe("catalogAccess", () => {
  it("shows everything in a public catalog", () => {
    expect(catalogAccess(settings("public"), false)).toEqual(
      FULL_CATALOG_ACCESS
    )
    expect(catalogAccess(settings("public"), true)).toEqual(FULL_CATALOG_ACCESS)
  })

  it("hides prices and ordering from guests when prices need a login", () => {
    expect(catalogAccess(settings("login_to_see_prices"), false)).toEqual({
      signInToView: false,
      showPrices: false,
      canOrder: false,
    })
    expect(catalogAccess(settings("login_to_see_prices"), true)).toEqual(
      FULL_CATALOG_ACCESS
    )
  })

  it("sends guests to sign in when the catalog needs a login", () => {
    expect(catalogAccess(settings("login_to_view"), false)).toEqual({
      signInToView: true,
      showPrices: false,
      canOrder: false,
    })
    expect(catalogAccess(settings("login_to_view"), true)).toEqual(
      FULL_CATALOG_ACCESS
    )
  })

  it("turns ordering off for everyone in catalog-only mode", () => {
    expect(catalogAccess(settings("public", "catalog_only"), true)).toEqual({
      signInToView: false,
      showPrices: true,
      canOrder: false,
    })
    expect(
      catalogAccess(settings("login_to_see_prices", "catalog_only"), false)
    ).toEqual({ signInToView: false, showPrices: false, canOrder: false })
  })
})

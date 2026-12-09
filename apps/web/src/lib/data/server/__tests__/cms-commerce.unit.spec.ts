import { beforeEach, describe, expect, it, vi } from "vitest"

import type { CmsBlock } from "@/lib/cms/types"

vi.mock("@tanstack/react-start/server-only", () => ({}))

const listProducts = vi.fn()
const listCategories = vi.fn()
const getCollectionByHandle = vi.fn()

vi.mock("@/lib/data/server/products", () => ({ listProducts }))
vi.mock("@/lib/data/server/categories", () => ({ listCategories }))
vi.mock("@/lib/data/server/collections", () => ({ getCollectionByHandle }))
const readCatalogCategories = vi.fn()
vi.mock("@/lib/data/server/cms-catalog", () => ({ readCatalogCategories }))

const { resolveCommerce } = await import("../cms-commerce")

const common = { anchorId: null, background: "default" as const }

const rail = (
  id: string,
  source: Extract<CmsBlock, { type: "productRail" }>["source"],
  limit: number
): CmsBlock => ({
  ...common,
  id,
  type: "productRail",
  heading: "Rail",
  badge: null,
  source,
  limit,
  viewAll: null,
})

const grid = (id: string, handles: string[]): CmsBlock => ({
  ...common,
  id,
  type: "categoryGrid",
  heading: null,
  style: "chips",
  handles,
})

const products = (...handles: string[]) => ({
  response: {
    products: handles.map((handle) => ({ id: handle, handle })),
    count: handles.length,
  },
  nextPage: null,
})

describe("resolveCommerce", () => {
  beforeEach(() => {
    vi.resetAllMocks()
    readCatalogCategories.mockResolvedValue(new Map())
    listProducts.mockResolvedValue(products())
    listCategories.mockResolvedValue([])
  })

  it("keeps the editor's order for hand-picked products, skips missing ones, then applies the limit", async () => {
    // Medusa returns them in its own order, without the deleted handle "gone".
    listProducts.mockResolvedValueOnce(products("d", "c", "a", "b"))
    const data = await resolveCommerce(
      [
        rail(
          "r",
          { kind: "products", handles: ["a", "gone", "b", "c", "d"] },
          2
        ),
      ],
      "dk"
    )
    expect(listProducts).toHaveBeenCalledWith({
      countryCode: "dk",
      queryParams: expect.objectContaining({
        handle: ["a", "gone", "b", "c", "d"],
        limit: 5,
        fields: expect.stringContaining("+variants.manage_inventory"),
      }),
    })
    expect(data.products.r.map((product) => product.handle)).toEqual(["a", "b"])
  })

  it("looks up collections and categories by handle, in the visitor's country", async () => {
    getCollectionByHandle.mockResolvedValueOnce({ id: "pcol_1" })
    listCategories.mockResolvedValueOnce([])
    listProducts.mockResolvedValueOnce(products("a", "b", "c"))
    const data = await resolveCommerce(
      [
        rail("col", { kind: "collection", handle: "summer" }, 2),
        rail("cat", { kind: "category", handle: "deleted" }, 4),
      ],
      "de"
    )
    expect(listProducts).toHaveBeenCalledTimes(1)
    expect(listProducts).toHaveBeenCalledWith({
      countryCode: "de",
      queryParams: expect.objectContaining({
        collection_id: ["pcol_1"],
        limit: 2,
      }),
    })
    expect(data.products.col).toHaveLength(2)
    expect(data.products.cat).toEqual([])
  })

  it("shows top-level categories for an empty list and keeps the order of a chosen one", async () => {
    listCategories
      .mockResolvedValueOnce([
        { id: "1", handle: "tools", parent_category_id: null },
        { id: "2", handle: "drills", parent_category_id: "1" },
      ])
      .mockResolvedValueOnce([
        { id: "3", handle: "b" },
        { id: "4", handle: "a" },
      ])
    const data = await resolveCommerce(
      [grid("all", []), grid("some", ["a", "x", "b"])],
      "dk"
    )
    expect(data.categories.all.map((c) => c.handle)).toEqual(["tools"])
    expect(data.categories.some.map((c) => c.handle)).toEqual(["a", "b"])
  })

  it("leaves the rest of the page when one lookup fails", async () => {
    getCollectionByHandle.mockRejectedValueOnce(new Error("Medusa down"))
    listCategories.mockResolvedValueOnce([{ id: "1", handle: "a" }])
    const data = await resolveCommerce(
      [rail("r", { kind: "collection", handle: "x" }, 4), grid("g", ["a"])],
      "dk"
    )
    expect(Object.hasOwn(data.products, "r")).toBe(false)
    expect(data.categories.g).toHaveLength(1)
  })

  it("adds each category's CMS image and Medusa product count, and the top-level total", async () => {
    vi.stubEnv("CMS_MEDIA_URL", "https://media.example")
    listCategories.mockResolvedValueOnce([
      {
        id: "pcat_1",
        name: "Tools",
        handle: "tools",
        parent_category_id: null,
      },
      {
        id: "pcat_2",
        name: "Bags",
        handle: "bags",
        parent_category_id: null,
        metadata: { featured_image: "https://files.example/bags.webp" },
      },
    ])
    readCatalogCategories.mockResolvedValueOnce(
      new Map([
        [
          "pcat_1",
          {
            medusaId: "pcat_1",
            image: {
              id: 1,
              url: "https://media.example/a.jpg",
              alt: "Tools",
              width: 800,
              height: 800,
              mimeType: "image/jpeg",
              sizes: {},
            },
          },
        ],
      ])
    )
    listProducts.mockImplementation(async ({ queryParams }) => {
      if (queryParams.category_id[0] === "pcat_2") throw new Error("down")
      return { response: { products: [], count: 7 }, nextPage: null }
    })

    const data = await resolveCommerce([grid("g", [])], "dk")

    expect(readCatalogCategories).toHaveBeenCalledWith(["pcat_1", "pcat_2"])
    expect(listProducts).toHaveBeenCalledWith({
      countryCode: "dk",
      queryParams: { category_id: ["pcat_1"], limit: 1, fields: "id" },
    })
    expect(data.categories.g.map((c) => [c.handle, c.productCount])).toEqual([
      ["tools", 7],
      ["bags", null],
    ])
    expect(data.categories.g[0].image?.url).toBe("https://media.example/a.jpg")
    expect(data.categories.g[1].image).toBeNull()
    expect(data.categories.g.map((c) => c.featuredImage)).toEqual([
      null,
      "https://files.example/bags.webp",
    ])
    // One top-level read serves the grid and the total.
    expect(listCategories).toHaveBeenCalledTimes(1)
    expect(data.categoryTotal).toBe(2)
    vi.unstubAllEnvs()
  })

  it("only takes an http(s) URL as a category's featured image", async () => {
    listCategories.mockResolvedValueOnce(
      [
        "javascript:alert(1)",
        "/relative.png",
        42,
        "http://localhost:9000/static/a.webp",
      ].map((featured_image, i) => ({
        id: `pcat_${i}`,
        name: `C${i}`,
        handle: `c${i}`,
        parent_category_id: null,
        metadata: { featured_image },
      }))
    )

    const data = await resolveCommerce([grid("g", [])], "dk")

    expect(data.categories.g.map((c) => c.featuredImage)).toEqual([
      null,
      null,
      null,
      "http://localhost:9000/static/a.webp",
    ])
  })

  it("counts a category's products together with its subcategories'", async () => {
    listCategories.mockResolvedValue([
      {
        id: "pcat_1",
        name: "Clothing",
        handle: "clothing",
        parent_category_id: null,
      },
      {
        id: "pcat_2",
        name: "Shirts",
        handle: "shirts",
        parent_category_id: "pcat_1",
      },
      {
        id: "pcat_3",
        name: "Tees",
        handle: "tees",
        parent_category_id: "pcat_2",
      },
    ])
    await resolveCommerce([grid("g", [])], "dk")
    expect(listProducts).toHaveBeenCalledWith({
      countryCode: "dk",
      queryParams: {
        category_id: ["pcat_1", "pcat_2", "pcat_3"],
        limit: 1,
        fields: "id",
      },
    })
  })

  it("reads a quick order's product by handle with every variant, and skips a missing one", async () => {
    listProducts
      .mockResolvedValueOnce(products("crew"))
      .mockResolvedValueOnce(products())
    const block = (id: string, productHandle: string): CmsBlock => ({
      ...common,
      id,
      type: "quickOrder",
      heading: null,
      productHandle,
      variantIds: [],
    })
    const data = await resolveCommerce(
      [block("q", "crew"), block("gone", "gone")],
      "dk"
    )
    expect(listProducts).toHaveBeenCalledWith({
      countryCode: "dk",
      queryParams: expect.objectContaining({ handle: ["crew"], limit: 1 }),
    })
    expect(data.quickOrders.q.handle).toBe("crew")
    expect(Object.hasOwn(data.quickOrders, "gone")).toBe(false)
  })
})

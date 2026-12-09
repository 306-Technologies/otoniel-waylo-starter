import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("@tanstack/react-start/server-only", () => ({}))

const { readCatalogCategories, clearCatalogCache } = await import(
  "../cms-catalog"
)

const respond = (docs: unknown[]) =>
  vi.fn().mockResolvedValue(new Response(JSON.stringify({ docs })))

describe("readCatalogCategories", () => {
  beforeEach(() => {
    clearCatalogCache()
    vi.stubEnv("CMS_URL", "http://cms.test")
    vi.stubEnv("CMS_STOREFRONT_API_KEY", "key")
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it("asks only for valid Medusa ids, with the storefront key, and drops archived documents", async () => {
    const fetch = respond([
      { medusaId: "pcat_1", image: null },
      { medusaId: "pcat_2", archived: true },
      { medusaId: "pcat_other" },
    ])
    vi.stubGlobal("fetch", fetch)

    const docs = await readCatalogCategories(["pcat_2", "pcat_1", "bad id&x=1"])

    const [url, init] = fetch.mock.calls[0]
    expect(new URL(url).searchParams.get("where[medusaId][in]")).toBe(
      "pcat_1,pcat_2"
    )
    expect(init.headers.Authorization).toBe("users API-Key key")
    expect([...docs.keys()]).toEqual(["pcat_1"])
  })

  it("reads nothing without a key, and nothing breaks when the CMS fails", async () => {
    const fetch = vi.fn().mockRejectedValue(new Error("down"))
    vi.stubGlobal("fetch", fetch)
    expect((await readCatalogCategories(["pcat_1"])).size).toBe(0)

    vi.stubEnv("CMS_STOREFRONT_API_KEY", "")
    clearCatalogCache()
    expect((await readCatalogCategories(["pcat_1"])).size).toBe(0)
    expect(fetch).toHaveBeenCalledTimes(1)
  })
})

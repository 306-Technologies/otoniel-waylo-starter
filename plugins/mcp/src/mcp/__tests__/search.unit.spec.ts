import { isValidPath } from "../call-api"
import { OPERATIONS } from "../operations"
import { searchOperations } from "../search"

describe("searchOperations", () => {
  it("finds Waylo Commerce routes", () => {
    const [first] = searchOperations(OPERATIONS, { query: "list companies", api: "admin" })

    expect(first).toMatchObject({ source: "waylo", method: "GET", path: "/admin/companies" })
  })

  it("finds the core commerce routes", () => {
    const results = searchOperations(OPERATIONS, { query: "list products", api: "admin" })

    expect(results[0]).toMatchObject({ source: "core", method: "GET", path: "/admin/products" })
  })

  it("filters by API and respects the limit", () => {
    const results = searchOperations(OPERATIONS, { query: "cart", api: "store", limit: 3 })

    expect(results).toHaveLength(3)
    expect(results.every((operation) => operation.api === "store")).toBe(true)
  })

  it("returns nothing when no word matches", () => {
    expect(searchOperations(OPERATIONS, { query: "zzqx" })).toEqual([])
  })

  it("reports body fields with required ones marked", () => {
    const [create] = searchOperations(OPERATIONS, { query: "create company", api: "admin" })

    expect(create?.method).toBe("POST")
    expect(create?.body_fields).toEqual(expect.arrayContaining(["name*", "email*"]))
  })

  it("only indexes paths the call tools can reach", () => {
    const unreachable = OPERATIONS.filter((operation) => !isValidPath(operation.api, operation.path.replace(/[{}]/g, "")))

    expect(unreachable).toEqual([])
  })

  it.each(["address", "addresses"])("finds address routes for %s", (query) => {
    const results = searchOperations(OPERATIONS, { query: `company ${query}`, api: "store", limit: 50 })

    expect(results).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ method: "GET", path: "/store/companies/me/addresses" }),
      ])
    )
  })

  it("matches singular and plural of words ending in s", () => {
    const status = searchOperations(OPERATIONS, { query: "status", api: "admin", limit: 50 })
    const statuses = searchOperations(OPERATIONS, { query: "statuses", api: "admin", limit: 50 })

    expect(statuses.map((operation) => operation.operation_id)).toEqual(
      status.map((operation) => operation.operation_id)
    )
  })
})

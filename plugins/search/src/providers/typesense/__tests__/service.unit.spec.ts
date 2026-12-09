import { createTypesenseClient, TypesenseError } from "../client"
import TypesenseSearchService from "../service"
import { productIndex } from "./fixtures"

type Call = { method: string; url: URL; body: string | undefined; headers: Headers }

const fakeFetch = (answer: (call: Call) => { status: number; body: string }) => {
  const calls: Call[] = []
  const fetchImpl = async (input: string | URL | Request, init: RequestInit = {}) => {
    const call = {
      method: init.method ?? "GET",
      url: new URL(input instanceof Request ? input.url : input),
      body: typeof init.body === "string" ? init.body : undefined,
      headers: new Headers(init.headers),
    }
    calls.push(call)
    const { status, body } = answer(call)
    return new Response(body, { status })
  }
  return { calls, fetchImpl }
}

const OPTIONS = {
  url: "http://localhost:8118",
  api_key: "test-key",
  collection_prefix: "waylo_commerce_acme_",
}

const serviceWith = (fetchImpl: ReturnType<typeof fakeFetch>["fetchImpl"]) => {
  jest.spyOn(globalThis, "fetch").mockImplementation(fetchImpl)
  return new TypesenseSearchService({}, OPTIONS)
}

afterEach(() => jest.restoreAllMocks())

describe("createTypesenseClient", () => {
  it("sends the key in its header and reports failed import lines", async () => {
    const { calls, fetchImpl } = fakeFetch(() => ({
      status: 200,
      body: '{"success":true}\n{"success":false,"error":"Field `title` must be a string."}',
    }))
    const client = createTypesenseClient({ url: new URL("http://localhost:8118"), apiKey: "k" }, fetchImpl)

    const lines = await client.importDocuments("c", [{ id: "1" }, { id: "2" }])

    expect(calls[0].url.toString()).toBe("http://localhost:8118/collections/c/documents/import?action=upsert")
    expect(calls[0].headers.get("X-TYPESENSE-API-KEY")).toBe("k")
    expect(calls[0].body).toBe('{"id":"1"}\n{"id":"2"}')
    expect(lines).toEqual([
      { success: true, error: undefined },
      { success: false, error: "Field `title` must be a string." },
    ])
  })

  it("never puts the key in an error and keeps the status for rate limits", async () => {
    const failing = createTypesenseClient({ url: new URL("http://localhost:8118"), apiKey: "secret-key" }, async () => {
      throw new TypeError("Invalid header value secret-key")
    })
    await expect(failing.listCollections()).rejects.toThrow("Listing collections failed (TypeError)")

    const limited = createTypesenseClient(
      { url: new URL("http://localhost:8118"), apiKey: "k" },
      async () => new Response('{"message":"Rate limit exceeded"}', { status: 429 }),
    )
    const error = await limited.listCollections().catch((e: unknown) => e)
    expect(error).toBeInstanceOf(TypesenseError)
    expect(error).toMatchObject({ status: 429, message: "Listing collections answered 429: Rate limit exceeded" })
  })

  it("surfaces an error a multi_search slot carries", async () => {
    const client = createTypesenseClient(
      { url: new URL("http://localhost:8118"), apiKey: "k" },
      async () => new Response('{"results":[{"code":404,"error":"Not found."}]}', { status: 200 }),
    )
    await expect(client.multiSearch([{ collection: "c" }])).rejects.toMatchObject({
      status: 404,
      type: "not_found",
    })
  })
})

describe("TypesenseSearchService", () => {
  it("only touches collections under its own prefix", async () => {
    const { calls, fetchImpl } = fakeFetch(() => ({ status: 200, body: "{}" }))
    const service = serviceWith(fetchImpl)

    await expect(service.deleteIndex({ index: "waylo_ai_products" })).rejects.toThrow(/outside this store's prefix/)
    await expect(service.clearIndex({ index: "waylo_commerce_acme2_product_v1" })).rejects.toThrow(/outside/)
    expect(calls).toHaveLength(0)
  })

  it("lists only its own collections", async () => {
    const { fetchImpl } = fakeFetch(() => ({
      status: 200,
      body: JSON.stringify([
        { name: "waylo_ai_products", num_documents: 10 },
        { name: "waylo_commerce_acme_product_v1", num_documents: 4, created_at: 1_700_000_000 },
      ]),
    }))
    const service = serviceWith(fetchImpl)

    expect(await service.listIndexes()).toEqual([
      {
        name: "waylo_commerce_acme_product_v1",
        provider: "typesense",
        document_count: 4,
        created_at: new Date(1_700_000_000_000),
      },
    ])
  })

  it("rebuilds the collection on upsertIndex and deletes documents by id", async () => {
    const { calls, fetchImpl } = fakeFetch((call) => ({
      status: call.method === "DELETE" && !call.url.pathname.endsWith("/documents") ? 404 : 200,
      body: "{}",
    }))
    const service = serviceWith(fetchImpl)

    await service.upsertIndex({ index: productIndex({ physical_name: "waylo_commerce_acme_product_v2" }) })
    await service.deleteDocuments({ index: "waylo_commerce_acme_product_v2", filters: { id: ["p1", "p2"] } })

    expect(calls.map((call) => `${call.method} ${call.url.pathname}${call.url.search}`)).toEqual([
      "DELETE /collections/waylo_commerce_acme_product_v2",
      "POST /collections",
      "DELETE /collections/waylo_commerce_acme_product_v2/documents?filter_by=id%3A%3D%5B%60p1%60%2C+%60p2%60%5D",
    ])
    expect(JSON.parse(calls[1].body ?? "{}").name).toBe("waylo_commerce_acme_product_v2")
    await expect(
      service.deleteDocuments({ index: "waylo_commerce_acme_product_v2", filters: { status: "draft" } }),
    ).rejects.toThrow(/needs a filter on id/)
  })

  it("fails an upsert when any document is refused", async () => {
    const { fetchImpl } = fakeFetch(() => ({ status: 200, body: '{"success":false,"error":"bad"}' }))
    const service = serviceWith(fetchImpl)

    await expect(
      service.upsertDocuments({
        index: "waylo_commerce_acme_product_v1",
        definition: productIndex(),
        documents: [{ id: "p1" }],
      }),
    ).rejects.toThrow("Importing into waylo_commerce_acme_product_v1: 1 of 1 documents failed (bad)")
  })
})

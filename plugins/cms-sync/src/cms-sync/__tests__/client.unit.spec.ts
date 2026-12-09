import { CmsError, createCmsClient, type Fetch } from "../client"

type Call = { method: string; url: URL; body: unknown; auth: string | null }

// A fake CMS: answers each call with the next response and records what was sent.
const fakeCms = (responses: { status: number; json?: unknown }[]) => {
  const calls: Call[] = []
  const fetchImpl: Fetch = async (url, init) => {
    calls.push({
      method: init.method ?? "GET",
      url,
      body: typeof init.body === "string" ? JSON.parse(init.body) : null,
      auth: new Headers(init.headers).get("Authorization"),
    })
    const next = responses.shift()
    if (!next) throw new Error("Unexpected CMS call")
    return new Response(JSON.stringify(next.json ?? {}), {
      status: next.status,
    })
  }
  const client = createCmsClient(
    { url: new URL("https://cms.example.test"), apiKey: "sync-key" },
    fetchImpl,
  )
  return { client, calls }
}

describe("CMS client", () => {
  it("updates by medusaId with the sync key", async () => {
    const { client, calls } = fakeCms([
      { status: 200, json: { docs: [{ id: 1 }] } },
    ])
    await client.upsert("catalog-products", "prod_01", { title: "Shirt" })
    expect(calls).toHaveLength(1)
    expect(calls[0].method).toBe("PATCH")
    expect(calls[0].auth).toBe("users API-Key sync-key")
    expect(calls[0].url.pathname).toBe("/api/catalog-products")
    expect(calls[0].url.searchParams.get("where[medusaId][equals]")).toBe(
      "prod_01",
    )
    expect(calls[0].url.searchParams.get("locale")).toBe("en")
  })

  it("creates when nothing matched, with the medusaId", async () => {
    const { client, calls } = fakeCms([
      { status: 200, json: { docs: [] } },
      { status: 201 },
    ])
    await client.upsert("catalog-products", "prod_01", { title: "Shirt" })
    expect(calls.map((call) => call.method)).toEqual(["PATCH", "POST"])
    expect(calls[1].body).toEqual({ title: "Shirt", medusaId: "prod_01" })
  })

  it("retries a create that lost the race as an update", async () => {
    const { client, calls } = fakeCms([
      { status: 200, json: { docs: [] } },
      { status: 400, json: { errors: [{ message: "Value must be unique" }] } },
      { status: 200, json: { docs: [{ id: 1 }] } },
    ])
    await client.upsert("catalog-products", "prod_01", { title: "Shirt" })
    expect(calls.map((call) => call.method)).toEqual(["PATCH", "POST", "PATCH"])
  })

  it("marks 5xx, 429 and network errors retryable, other 4xx not", async () => {
    const failing = async (status: number) => {
      const { client } = fakeCms([
        { status, json: { errors: [{ message: "nope" }] } },
      ])
      return client
        .upsert("catalog-products", "prod_01", {})
        .catch((error: unknown) => error)
    }
    for (const [status, retryable] of [
      [500, true],
      [503, true],
      [429, true],
      [408, true],
      [423, true],
      [400, false],
      [403, false],
    ] as const) {
      const error = await failing(status)
      expect(error).toBeInstanceOf(CmsError)
      expect(error).toMatchObject({ status, retryable })
    }
    const offline = createCmsClient(
      { url: new URL("https://cms.example.test"), apiKey: "k" },
      async () => {
        throw new Error("ECONNREFUSED")
      },
    )
    await expect(
      offline.upsert("catalog-products", "prod_01", {}),
    ).rejects.toMatchObject({ retryable: true })
  })

  it("never copies fetch's message, which can hold the key", async () => {
    const leaky = createCmsClient(
      { url: new URL("https://cms.example.test"), apiKey: "k" },
      async () => {
        throw Object.assign(
          new TypeError('invalid header value "users API-Key secret"'),
          { cause: { code: "ERR_INVALID_CHAR" } },
        )
      },
    )
    const error = await leaky
      .upsert("catalog-products", "prod_01", {})
      .catch((caught: unknown) => caught)
    expect(error).toBeInstanceOf(CmsError)
    expect(String(error)).not.toContain("secret")
    expect(String(error)).toContain("TypeError ERR_INVALID_CHAR")
  })

  it("refuses an empty medusaId and an update matching many", async () => {
    const { client, calls } = fakeCms([
      { status: 200, json: { docs: [{ id: 1 }, { id: 2 }] } },
    ])
    await expect(
      client.archive("catalog-products", "", { archived: true }),
    ).rejects.toMatchObject({ retryable: false })
    expect(calls).toHaveLength(0)
    await expect(
      client.upsert("catalog-products", "prod_01", {}),
    ).rejects.toMatchObject({ retryable: false })
  })

  it("overrides editor locks and retries Payload's hidden or lock errors", async () => {
    const { client, calls } = fakeCms([
      { status: 200, json: { docs: [{ id: 1 }] } },
    ])
    await client.upsert("catalog-products", "prod_01", {})
    expect(calls[0].url.searchParams.get("overrideLock")).toBe("true")
    expect(calls[0].url.searchParams.get("select[id]")).toBe("true")

    for (const error of [
      { message: "Something went wrong.", isPublic: false },
      { message: "Document with ID 1 is currently locked by another user" },
    ]) {
      const failing = fakeCms([{ status: 400, json: { errors: [error] } }])
      await expect(
        failing.client.upsert("catalog-products", "prod_01", {}),
      ).rejects.toMatchObject({ status: 400, retryable: true })
    }
  })

  it("fails a create whose follow-up update still matches nothing", async () => {
    const { client, calls } = fakeCms([
      { status: 200, json: { docs: [] } },
      { status: 400, json: { errors: [{ message: "handle is invalid" }] } },
      { status: 200, json: { docs: [] } },
    ])
    await expect(
      client.upsert("catalog-products", "prod_01", {}),
    ).rejects.toMatchObject({
      message: expect.stringContaining("Creating catalog-products prod_01"),
      retryable: false,
    })
    expect(calls).toHaveLength(3)
  })

  it("refuses a 200 that isn't Payload, and non-numeric ids", async () => {
    const { client } = fakeCms([{ status: 200, json: { ok: true } }])
    await expect(
      client.archive("catalog-products", "prod_01", {}),
    ).rejects.toMatchObject({ retryable: false })
    const uuid = fakeCms([
      { status: 200, json: { docs: [{ id: "a-b", medusaId: "pcat_01" }] } },
    ])
    await expect(
      uuid.client.payloadIds("catalog-categories", ["pcat_01"]),
    ).rejects.toThrow("non-numeric")
  })

  it("pages the sweep by Payload id", async () => {
    const full = Array.from({ length: 200 }, (_, index) => ({
      id: index + 11,
      medusaId: `prod_${index}`,
    }))
    const { client, calls } = fakeCms([
      { status: 200, json: { docs: full, hasNextPage: true } },
      {
        status: 200,
        json: { docs: [{ id: 300, medusaId: "prod_x" }], hasNextPage: false },
      },
    ])
    const before = new Date("2026-11-12T10:00:00.000Z")
    const first = await client.listMedusaIds("catalog-products", before, 0)
    expect(first.medusaIds).toHaveLength(200)
    expect(first.lastId).toBe(210)
    const second = await client.listMedusaIds("catalog-products", before, 210)
    expect(second).toEqual({ medusaIds: ["prod_x"], lastId: null })
    expect(calls[1].url.searchParams.get("where[id][greater_than]")).toBe("210")
    expect(
      calls[0].url.searchParams.get("where[medusaUpdatedAt][less_than]"),
    ).toBe("2026-11-12T10:00:00.000Z")
    expect(calls[0].url.searchParams.get("where[archived][equals]")).toBe(
      "false",
    )
  })

  it("refuses pages cut short by the CMS's maxLimit", async () => {
    const { client } = fakeCms([
      {
        status: 200,
        json: { docs: [{ id: 1, medusaId: "pcat_01" }], hasNextPage: true },
      },
    ])
    await expect(
      client.payloadIds("catalog-categories", ["pcat_01", "pcat_02"]),
    ).rejects.toThrow("maxLimit")
  })

  it("archives without creating", async () => {
    const { client, calls } = fakeCms([{ status: 200, json: { docs: [] } }])
    await client.archive("catalog-products", "prod_01", { archived: true })
    expect(calls.map((call) => call.method)).toEqual(["PATCH"])
  })

  it("maps Medusa ids to Payload ids, skipping ones the CMS lacks", async () => {
    const { client, calls } = fakeCms([
      { status: 200, json: { docs: [{ id: 7, medusaId: "pcat_01" }] } },
    ])
    const ids = await client.payloadIds("catalog-categories", [
      "pcat_01",
      "pcat_02",
    ])
    expect([...ids]).toEqual([["pcat_01", 7]])
    expect(calls[0].url.searchParams.get("where[medusaId][in]")).toBe(
      "pcat_01,pcat_02",
    )
  })
})

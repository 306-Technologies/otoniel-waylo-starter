import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("@tanstack/react-start/server-only", () => ({}))

import { clearPageCache, readPublishedPage } from "../cms-pages"

const ok = (docs: unknown[]) =>
  new Response(JSON.stringify({ docs, totalDocs: docs.length }), {
    status: 200,
  })

describe("readPublishedPage", () => {
  const fetchMock = vi.fn<typeof fetch>()

  beforeEach(() => {
    clearPageCache()
    fetchMock.mockReset()
    vi.stubGlobal("fetch", fetchMock)
    vi.stubEnv("CMS_URL", "https://cms.example.com")
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  it("never calls the CMS for a slug that fails the pattern", async () => {
    for (const slug of ["Bad", "a--b", "../users", "x".repeat(97), "a?b=c"]) {
      expect(await readPublishedPage(slug)).toEqual({ status: "missing" })
    }
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("reads the published page with depth 1 and an encoded query", async () => {
    fetchMock.mockResolvedValueOnce(ok([{ id: 1 }]))
    expect(await readPublishedPage("spring-sale")).toEqual({
      status: "found",
      page: { id: 1 },
    })
    const [url, init] = fetchMock.mock.calls[0]
    expect(String(url)).toBe(
      "https://cms.example.com/api/pages?where%5Bslug%5D%5Bequals%5D=spring-sale&depth=1&limit=1"
    )
    // Anonymous: no credentials, so the CMS only ever returns published pages.
    expect(new Headers(init?.headers).has("Authorization")).toBe(false)
  })

  it("caches a found page and a confirmed miss, but not errors", async () => {
    fetchMock
      .mockResolvedValueOnce(ok([{ id: 1 }]))
      .mockResolvedValueOnce(ok([]))
    await readPublishedPage("a")
    await readPublishedPage("a")
    expect(await readPublishedPage("b")).toEqual({ status: "missing" })
    expect(await readPublishedPage("b")).toEqual({ status: "missing" })
    expect(fetchMock).toHaveBeenCalledTimes(2)

    fetchMock
      .mockResolvedValueOnce(new Response("down", { status: 503 }))
      .mockRejectedValueOnce(new Error("timeout"))
      .mockResolvedValueOnce(ok([{ id: 3 }]))
    expect(await readPublishedPage("c")).toEqual({ status: "unavailable" })
    expect(await readPublishedPage("c")).toEqual({ status: "unavailable" })
    expect(await readPublishedPage("c")).toEqual({
      status: "found",
      page: { id: 3 },
    })
  })

  it("shares one CMS call between concurrent requests for a slug", async () => {
    fetchMock.mockResolvedValue(ok([{ id: 1 }]))
    const reads = await Promise.all([
      readPublishedPage("a"),
      readPublishedPage("a"),
    ])
    expect(reads[1]).toEqual({ status: "found", page: { id: 1 } })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it("expires entries after 10 seconds", async () => {
    vi.useFakeTimers()
    try {
      fetchMock.mockResolvedValue(ok([{ id: 1 }]))
      await readPublishedPage("a")
      vi.advanceTimersByTime(10_001)
      await readPublishedPage("a")
      expect(fetchMock).toHaveBeenCalledTimes(2)
    } finally {
      vi.useRealTimers()
    }
  })

  it("is unavailable for a response that isn't a list", async () => {
    fetchMock.mockResolvedValueOnce(new Response("{}", { status: 200 }))
    expect(await readPublishedPage("a")).toEqual({ status: "unavailable" })
  })

  it("has no pages without CMS_URL, so other slugs 404", async () => {
    vi.stubEnv("CMS_URL", "")
    expect(await readPublishedPage("b")).toEqual({ status: "missing" })
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

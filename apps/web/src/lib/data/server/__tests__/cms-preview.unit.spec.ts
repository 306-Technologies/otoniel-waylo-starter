import { readFileSync } from "node:fs"
import path from "node:path"

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("@tanstack/react-start/server-only", () => ({}))
const cookies = vi.hoisted(() => ({ value: {} as Record<string, string> }))
const setResponseHeader = vi.hoisted(() => vi.fn())
vi.mock("@tanstack/react-start/server", () => ({
  getCookies: () => cookies.value,
  setResponseHeader,
}))

import { contractExample } from "@/lib/cms/__tests__/fixtures"
import {
  parseOrigin,
  previewSettings,
  readPreviewPage,
  signPreviewValue,
  verifyPreviewValue,
  type PreviewSettings,
} from "../cms-preview"
import {
  MAX_BODY_BYTES,
  handlePreviewData,
  handlePreviewExit,
  handlePreviewStart,
  withoutPageLinks,
} from "../cms-preview-routes"

// Test values, not real secrets.
const SECRET = "0123456789abcdef0123456789abcdef"
const KEY = "preview-key-preview-key-preview-key"
const NOW = 1_800_000_000

const settings: PreviewSettings = {
  secret: SECRET,
  apiKey: KEY,
  publicOrigin: "https://cms.example.com",
  cmsUrl: "http://cms.internal:8001",
  storefrontOrigin: "https://shop.example.com",
}

const PREVIEW_HEADERS = {
  "content-security-policy": "frame-ancestors https://cms.example.com",
  "cache-control": "private, no-store",
  "x-robots-tag": "noindex",
}

const expectPreviewHeaders = (res: Response) => {
  for (const [name, value] of Object.entries(PREVIEW_HEADERS)) {
    expect(res.headers.get(name)).toBe(value)
  }
  expect(res.headers.get("x-frame-options")).toBeNull()
  expect(res.headers.get("access-control-allow-origin")).toBeNull()
}

const cookieFor = (id: number, slug: string, exp = NOW + 3600) =>
  `__Host-waylo-preview-${id}=${signPreviewValue(SECRET, "cookie", {
    id,
    slug,
    exp,
  })}`

const dataRequest = ({
  body = JSON.stringify({ endpoint: "pages/12", data: { title: "Draft" } }),
  cookie = cookieFor(12, "about-us"),
  headers = {},
}: {
  body?: string
  cookie?: string
  headers?: Record<string, string>
} = {}) =>
  new Request("https://shop.example.com/preview/data", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Sec-Fetch-Site": "same-origin",
      cookie,
      ...headers,
    },
    body,
  })

describe("preview values", () => {
  it("match the contract's test vector", () => {
    const spec = readFileSync(
      path.resolve(
        __dirname,
        "../../../../../../../docs/specs/content/README.md"
      ),
      "utf8"
    )
    const vector = signPreviewValue(SECRET, "token", {
      id: 12,
      slug: "about-us",
      exp: 1900000000,
    })
    expect(spec).toContain(`\`${vector}\``)
  })

  it("verify a valid token and refuse forged, swapped, expired and malformed ones", () => {
    const scope = { id: 12, slug: "about-us", exp: NOW + 600 }
    const token = signPreviewValue(SECRET, "token", scope)
    expect(verifyPreviewValue(SECRET, "token", token, NOW)).toEqual(scope)

    expect(verifyPreviewValue("x".repeat(32), "token", token, NOW)).toBeNull()
    expect(verifyPreviewValue(SECRET, "cookie", token, NOW)).toBeNull()
    expect(verifyPreviewValue(SECRET, "token", token, NOW + 600)).toBeNull()
    // A token can't live longer than its purpose allows.
    const long = signPreviewValue(SECRET, "token", {
      ...scope,
      exp: NOW + 7200,
    })
    expect(verifyPreviewValue(SECRET, "token", long, NOW)).toBeNull()

    const [body, signature] = token.split(".")
    for (const value of [
      null,
      "",
      body,
      `${body}.${signature}.x`,
      `${body}.${signature.slice(0, -2)}`,
      `${body}x.${signature}`,
      `${body}.${signature}`.padEnd(600, "a"),
    ]) {
      expect(verifyPreviewValue(SECRET, "token", value, NOW)).toBeNull()
    }
    for (const fields of ["0|about-us", "12|About", "12|a|b", "1.5|about-us"]) {
      const bad = signPreviewValue(SECRET, "token", {
        id: 1,
        slug: "x",
        exp: NOW + 60,
      }).replace(
        /^[^.]+/,
        Buffer.from(`${fields}|${NOW + 60}`).toString("base64url")
      )
      expect(verifyPreviewValue(SECRET, "token", bad, NOW)).toBeNull()
    }
  })
})

describe("previewSettings", () => {
  const env = (values: Record<string, string>): NodeJS.ProcessEnv => ({
    NODE_ENV: "development",
    CMS_PREVIEW_SECRET: SECRET,
    CMS_PREVIEW_API_KEY: KEY,
    CMS_PUBLIC_ORIGIN: "http://localhost:8001",
    CMS_URL: "http://localhost:8001",
    ...values,
  })

  it("is on with every setting valid", () => {
    expect(previewSettings(env({}))?.publicOrigin).toBe("http://localhost:8001")
  })

  it("is off when a setting is missing, short or invalid", () => {
    const cases: Record<string, string>[] = [
      { CMS_PREVIEW_SECRET: "" },
      { CMS_PREVIEW_SECRET: "short" },
      { CMS_PREVIEW_API_KEY: "x".repeat(31) },
      { CMS_PUBLIC_ORIGIN: "" },
      { CMS_PUBLIC_ORIGIN: "http://localhost:8001/admin" },
      { CMS_URL: "" },
      { NODE_ENV: "production", CMS_URL: "https://cms.example.com" },
      {
        NODE_ENV: "production",
        CMS_PUBLIC_ORIGIN: "https://cms.example.com",
        CMS_URL: "http://cms.internal",
      },
    ]
    for (const values of cases) {
      expect(previewSettings(env(values))).toBeNull()
    }
  })

  it("parses bare origins only", () => {
    expect(parseOrigin("https://cms.example.com/", true)).toBe(
      "https://cms.example.com"
    )
    expect(parseOrigin("https://user@cms.example.com", true)).toBeNull()
    expect(parseOrigin("https://cms.example.com?x=1", true)).toBeNull()
    expect(parseOrigin("javascript:alert(1)", false)).toBeNull()
  })
})

describe("GET /preview", () => {
  it("sets the page's cookie and redirects to its path", () => {
    const token = signPreviewValue(SECRET, "token", {
      id: 12,
      slug: "about-us",
      exp: NOW + 600,
    })
    const res = handlePreviewStart(
      new Request(`https://shop.example.com/preview?token=${token}`),
      settings,
      NOW
    )
    expect(res.status).toBe(303)
    expect(res.headers.get("location")).toMatch(/^\/[a-z]{2}\/about-us$/)
    expectPreviewHeaders(res)
    const cookie = res.headers.get("set-cookie") ?? ""
    expect(cookie).toMatch(
      /^__Host-waylo-preview-12=[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+; Path=\/; Max-Age=14400; HttpOnly; Secure; SameSite=None; Partitioned$/
    )
    const value = cookie.split(";")[0].split("=")[1]
    expect(verifyPreviewValue(SECRET, "cookie", value, NOW)).toEqual({
      id: 12,
      slug: "about-us",
      exp: NOW + 14400,
    })
  })

  it("sends home to the country root", () => {
    const token = signPreviewValue(SECRET, "token", {
      id: 1,
      slug: "home",
      exp: NOW + 600,
    })
    const res = handlePreviewStart(
      new Request(`https://shop.example.com/preview?token=${token}`),
      settings,
      NOW
    )
    expect(res.headers.get("location")).toMatch(/^\/[a-z]{2}$/)
  })

  it("shows the expired page for a bad token, and 404s when preview is off", async () => {
    const res = handlePreviewStart(
      new Request("https://shop.example.com/preview?token=nope"),
      settings,
      NOW
    )
    expect(res.status).toBe(401)
    expect(res.headers.get("set-cookie")).toBeNull()
    expectPreviewHeaders(res)
    expect(await res.text()).toContain("Save the page")

    const off = handlePreviewStart(
      new Request("https://shop.example.com/preview?token=nope"),
      null,
      NOW
    )
    expect(off.status).toBe(404)
  })
})

describe("GET /preview from outside the CMS", () => {
  const token = () =>
    signPreviewValue(SECRET, "token", {
      id: 12,
      slug: "about-us",
      exp: NOW + 600,
    })
  const start = (headers: Record<string, string>) =>
    handlePreviewStart(
      new Request(`https://shop.example.com/preview?token=${token()}`, {
        headers,
      }),
      settings,
      NOW
    )

  it("accepts the live-preview iframe and a page opened from the CMS", () => {
    expect(start({ "Sec-Fetch-Dest": "iframe" }).status).toBe(303)
    expect(
      start({
        "Sec-Fetch-Dest": "document",
        Referer: "https://cms.example.com/admin/collections/pages/12",
      }).status
    ).toBe(303)
  })

  it("refuses a token link opened anywhere else, so no cookie is planted on a buyer", () => {
    const cases: Record<string, string>[] = [
      { "Sec-Fetch-Dest": "document" },
      { "Sec-Fetch-Dest": "document", Referer: "https://mail.example.com/" },
      { "Sec-Fetch-Dest": "image" },
    ]
    for (const headers of cases) {
      const res = start(headers)
      expect(res.status).toBe(403)
      expect(res.headers.get("set-cookie")).toBeNull()
    }
  })
})

describe("withoutPageLinks", () => {
  it("drops internal link documents and non-media relations", () => {
    const data = {
      title: "Draft",
      layout: [
        {
          blockType: "richText",
          content: {
            root: {
              children: [
                {
                  type: "link",
                  fields: {
                    linkType: "internal",
                    doc: { relationTo: "pages", value: 13 },
                    url: "/x",
                  },
                },
                { type: "upload", relationTo: "media", value: 4 },
                { type: "relationship", relationTo: "pages", value: 13 },
              ],
            },
          },
        },
      ],
    }
    expect(withoutPageLinks(data)).toEqual({
      title: "Draft",
      layout: [
        {
          blockType: "richText",
          content: {
            root: {
              children: [
                { type: "link", fields: { linkType: "internal", url: "/x" } },
                { type: "upload", relationTo: "media", value: 4 },
              ],
            },
          },
        },
      ],
    })
    const parsed: unknown = JSON.parse('{"a":{"__proto__":{"polluted":true}}}')
    expect(JSON.stringify(withoutPageLinks(parsed))).toBe('{"a":{}}')
  })
})

describe("POST /preview/data", () => {
  const fetchMock = vi.fn<typeof fetch>()

  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal("fetch", fetchMock)
    vi.stubEnv("CMS_MEDIA_URL", "https://media.example.com")
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  it("populates through the CMS with the key and returns the mapped page", async () => {
    fetchMock.mockResolvedValueOnce(
      Response.json({ ...contractExample(), id: 99 })
    )
    const res = await handlePreviewData(
      dataRequest({
        body: JSON.stringify({
          endpoint: "pages/12",
          data: { title: "Draft" },
          depth: 9,
          locale: "x",
          select: { title: true },
        }),
      }),
      settings,
      NOW
    )
    expect(res.status).toBe(200)
    expect(res.headers.get("content-type")).toBe("application/json")
    expect(res.headers.get("x-content-type-options")).toBe("nosniff")
    expectPreviewHeaders(res)
    const page = await res.json()
    expect(page.id).toBe(12)
    expect(Array.isArray(page.blocks)).toBe(true)

    const [url, init] = fetchMock.mock.calls[0]
    expect(String(url)).toBe("http://cms.internal:8001/api/pages/12")
    expect(init?.method).toBe("POST")
    expect(init?.headers).toEqual({
      Accept: "application/json",
      Authorization: `users API-Key ${KEY}`,
      "Content-Type": "application/json",
      "X-Payload-HTTP-Method-Override": "GET",
    })
    expect(JSON.parse(String(init?.body))).toEqual({
      data: { title: "Draft" },
      depth: 1,
      draft: true,
    })
  })

  it.each([
    ["no cookie", { cookie: "" }, 401],
    ["another page's cookie", { cookie: cookieFor(13, "other") }, 401],
    [
      "a cookie renamed to this page",
      { cookie: cookieFor(13, "other").replace("-13=", "-12=") },
      401,
    ],
    ["an expired cookie", { cookie: cookieFor(12, "about-us", NOW - 1) }, 401],
    [
      "a cross-site request",
      { headers: { "Sec-Fetch-Site": "cross-site" } },
      403,
    ],
    [
      "a same-site request",
      { headers: { "Sec-Fetch-Site": "same-site" } },
      403,
    ],
    [
      "another content type",
      { headers: { "Content-Type": "text/plain" } },
      415,
    ],
    [
      "another collection",
      { body: JSON.stringify({ endpoint: "users/12", data: {} }) },
      400,
    ],
    [
      "a path in the id",
      { body: JSON.stringify({ endpoint: "pages/12/../../users", data: {} }) },
      400,
    ],
    [
      "a query in the endpoint",
      { body: JSON.stringify({ endpoint: "pages/12?depth=9", data: {} }) },
      400,
    ],
    [
      "data that isn't an object",
      { body: JSON.stringify({ endpoint: "pages/12", data: [] }) },
      400,
    ],
    ["invalid JSON", { body: "{" }, 400],
    [
      "a large body",
      {
        body: JSON.stringify({
          endpoint: "pages/12",
          data: { x: "a".repeat(MAX_BODY_BYTES) },
        }),
      },
      413,
    ],
  ] as const)("refuses %s", async (_, options, status) => {
    const res = await handlePreviewData(dataRequest(options), settings, NOW)
    expect(res.status).toBe(status)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("checks for a preview cookie before reading the body", async () => {
    const res = await handlePreviewData(
      dataRequest({ cookie: "", body: "x".repeat(MAX_BODY_BYTES + 1) }),
      settings,
      NOW
    )
    expect(res.status).toBe(401)
  })

  it("never forwards another page's reference to the CMS", async () => {
    fetchMock.mockResolvedValueOnce(Response.json(contractExample()))
    await handlePreviewData(
      dataRequest({
        body: JSON.stringify({
          endpoint: "pages/12",
          data: {
            layout: [{ fields: { doc: { relationTo: "pages", value: 13 } } }],
          },
        }),
      }),
      settings,
      NOW
    )
    const [, init] = fetchMock.mock.calls[0]
    expect(String(init?.body)).not.toContain('"pages"')
    expect(String(init?.body)).not.toContain('"doc"')
  })

  it("accepts an Origin equal to the storefront without Sec-Fetch-Site", async () => {
    fetchMock.mockResolvedValueOnce(Response.json(contractExample()))
    const request = dataRequest({
      headers: { Origin: "https://shop.example.com" },
    })
    request.headers.delete("sec-fetch-site")
    expect((await handlePreviewData(request, settings, NOW)).status).toBe(200)

    const other = dataRequest({ headers: { Origin: "https://evil.example" } })
    other.headers.delete("sec-fetch-site")
    expect((await handlePreviewData(other, settings, NOW)).status).toBe(403)
  })

  it("answers 502 when the CMS fails, and 404 when preview is off", async () => {
    fetchMock.mockResolvedValueOnce(new Response("no", { status: 500 }))
    expect((await handlePreviewData(dataRequest(), settings, NOW)).status).toBe(
      502
    )
    expect((await handlePreviewData(dataRequest(), null, NOW)).status).toBe(404)
  })
})

describe("GET /preview/exit", () => {
  it("clears one page's cookie, or every preview cookie", () => {
    const one = handlePreviewExit(
      new Request("https://shop.example.com/preview/exit?id=12"),
      settings
    )
    expect(one.status).toBe(303)
    expectPreviewHeaders(one)
    expect(one.headers.getSetCookie()).toEqual([
      "__Host-waylo-preview-12=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=None; Partitioned",
    ])

    const all = handlePreviewExit(
      new Request("https://shop.example.com/preview/exit", {
        headers: {
          cookie: `${cookieFor(12, "a")}; ${cookieFor(
            13,
            "b"
          )}; _medusa_jwt=x; __Host-waylo-preview-x=1`,
        },
      }),
      settings
    )
    expect(all.headers.getSetCookie().map((c) => c.split("=")[0])).toEqual([
      "__Host-waylo-preview-12",
      "__Host-waylo-preview-13",
    ])
  })
})

describe("readPreviewPage", () => {
  const fetchMock = vi.fn<typeof fetch>()

  beforeEach(() => {
    fetchMock.mockReset()
    setResponseHeader.mockReset()
    vi.stubGlobal("fetch", fetchMock)
    vi.stubEnv("NODE_ENV", "development")
    vi.stubEnv("CMS_PREVIEW_SECRET", SECRET)
    vi.stubEnv("CMS_PREVIEW_API_KEY", KEY)
    vi.stubEnv("CMS_PUBLIC_ORIGIN", "https://cms.example.com")
    vi.stubEnv("CMS_URL", "http://cms.internal:8001")
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
    cookies.value = {}
  })

  const now = Math.floor(Date.now() / 1000)
  const cookieValue = (id: number, slug: string) =>
    signPreviewValue(SECRET, "cookie", { id, slug, exp: now + 3600 })

  it("reads nothing without a cookie for this slug, so drafts never render without preview", async () => {
    cookies.value = { "__Host-waylo-preview-12": cookieValue(12, "other") }
    expect(await readPreviewPage("about-us")).toBeNull()
    cookies.value = { "__Host-waylo-preview-12": "forged.value" }
    expect(await readPreviewPage("about-us")).toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()
    expect(setResponseHeader).not.toHaveBeenCalled()
  })

  it("reads the draft by id with the key and sets the preview headers", async () => {
    cookies.value = { "__Host-waylo-preview-12": cookieValue(12, "about-us") }
    fetchMock.mockResolvedValueOnce(Response.json({ id: 12 }))
    expect(await readPreviewPage("about-us")).toEqual({
      status: "draft",
      page: { id: 12 },
      publicOrigin: "https://cms.example.com",
    })
    const [url, init] = fetchMock.mock.calls[0]
    expect(String(url)).toBe(
      "http://cms.internal:8001/api/pages/12?draft=true&depth=1"
    )
    expect(init?.headers).toEqual({
      Accept: "application/json",
      Authorization: `users API-Key ${KEY}`,
    })
    expect(Object.fromEntries(setResponseHeader.mock.calls)).toEqual({
      "Content-Security-Policy": "frame-ancestors https://cms.example.com",
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    })
  })

  it("is unavailable when the draft read fails", async () => {
    cookies.value = { "__Host-waylo-preview-12": cookieValue(12, "about-us") }
    fetchMock.mockResolvedValueOnce(new Response("no", { status: 403 }))
    expect(await readPreviewPage("about-us")).toEqual({ status: "unavailable" })
  })
})

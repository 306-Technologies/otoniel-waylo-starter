// Live preview tokens, checked against the test vector in docs/specs/content/README.md.
import { readFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

import type { PayloadRequest } from "payload"

import { describe, expect, it } from "vitest"

import { pagesLivePreview, parseOrigin, signPreviewValue } from "../preview"

const SECRET = "0123456789abcdef0123456789abcdef"
const dirname = path.dirname(fileURLToPath(import.meta.url))
const spec = readFileSync(
  path.resolve(dirname, "../../../../../docs/specs/content/README.md"),
  "utf8",
)

const env = (values: Record<string, string>): NodeJS.ProcessEnv => ({
  NODE_ENV: "test",
  ...values,
})

type UrlArgs = Parameters<
  Extract<
    NonNullable<ReturnType<typeof pagesLivePreview>>["url"],
    (...args: never[]) => unknown
  >
>[0]

const callUrl = (
  config: ReturnType<typeof pagesLivePreview>,
  data: Record<string, unknown>,
) => {
  const url = config?.url
  if (typeof url !== "function") throw new Error("Preview is off")
  const args: Pick<UrlArgs, "data" | "req"> = {
    data,
    req: {} as PayloadRequest,
  }
  return url(args as UrlArgs)
}

describe("preview tokens", () => {
  it("matches the contract's test vector", () => {
    const vector = signPreviewValue(SECRET, "token", {
      id: 12,
      slug: "about-us",
      exp: 1900000000,
    })
    expect(spec).toContain(`\`${vector}\``)
  })

  it("signs tokens and cookie values differently", () => {
    const value = { id: 12, slug: "about-us", exp: 1900000000 }
    expect(signPreviewValue(SECRET, "token", value)).not.toBe(
      signPreviewValue(SECRET, "cookie", value),
    )
  })

  it("is off without a long secret or a valid storefront origin", () => {
    const production = false
    expect(pagesLivePreview({ env: env({}), production })).toBeUndefined()
    expect(
      pagesLivePreview({
        env: env({
          CMS_PREVIEW_SECRET: "short",
          STOREFRONT_URL: "http://localhost:8000",
        }),
        production,
      }),
    ).toBeUndefined()
    for (const STOREFRONT_URL of [
      "",
      "localhost:8000",
      "http://localhost:8000/dk",
      "javascript:alert(1)",
    ]) {
      expect(
        pagesLivePreview({
          env: env({ CMS_PREVIEW_SECRET: SECRET, STOREFRONT_URL }),
          production,
        }),
      ).toBeUndefined()
    }
  })

  it("needs https:// in production", () => {
    expect(parseOrigin("http://shop.example.com", true)).toBeNull()
    expect(parseOrigin("https://shop.example.com", true)).toBe(
      "https://shop.example.com",
    )
    expect(parseOrigin("https://shop.example.com/", true)).toBe(
      "https://shop.example.com",
    )
  })

  it("builds a 10-minute token URL for a saved page with a valid slug", async () => {
    const now = 1_800_000_000_000
    const config = pagesLivePreview({
      env: env({
        CMS_PREVIEW_SECRET: SECRET,
        STOREFRONT_URL: "http://localhost:8000",
      }),
      production: false,
      now: () => now,
    })
    const url = await callUrl(config, { id: 12, slug: "about-us" })
    const expected = signPreviewValue(SECRET, "token", {
      id: 12,
      slug: "about-us",
      exp: now / 1000 + 600,
    })
    expect(url).toBe(`http://localhost:8000/preview?token=${expected}`)
  })

  it("gives no URL without an id or a valid slug", async () => {
    const config = pagesLivePreview({
      env: env({
        CMS_PREVIEW_SECRET: SECRET,
        STOREFRONT_URL: "http://localhost:8000",
      }),
      production: false,
    })
    for (const data of [
      { slug: "about-us" },
      { id: "12", slug: "about-us" },
      { id: 0, slug: "about-us" },
      { id: 12 },
      { id: 12, slug: "About Us" },
      { id: 12, slug: "preview" },
      { id: 12, slug: "a|b" },
    ]) {
      expect(await callUrl(config, data)).toBeNull()
    }
  })
})

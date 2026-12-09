// The CMS access model, checked on the built config without a database.
import type { PayloadRequest, SanitizedCollectionConfig } from "payload"

import { beforeAll, describe, expect, it } from "vitest"

import type { User } from "../payload-types"

import config from "../../payload.config"
import { ROLES } from "../access"
import { findDuplicateAnchor } from "../blocks/shared"
import { validateHref, validateSlug } from "../content-rules"
import { findRichTextProblem } from "../fields/rich-text"

type Role = User["role"]

const API_KEY_ROLES = ["preview", "sync", "storefront"] as const

// Access functions only read `req.user`.
const request = (role?: Role): PayloadRequest => {
  const user: (User & { collection: "users" }) | null = role
    ? {
        id: 1,
        role,
        email: "user@example.test",
        createdAt: "",
        updatedAt: "",
        collection: "users",
      }
    : null
  const req: Pick<PayloadRequest, "user"> = { user }
  return req as PayloadRequest
}

let collections: SanitizedCollectionConfig[]

beforeAll(async () => {
  collections = (await config).collections
})

const accessOf = (slug: string, operation: string) => {
  const collection = collections.find((item) => item.slug === slug)
  const access = collection?.access[operation as "read"]
  if (!access) throw new Error(`${slug} has no ${operation} access`)
  return (role?: Role) => access({ req: request(role) })
}

// The ADR 0017 model, with ADR 0019's API-key roles (`sync`, `storefront`) held to the same
// limits as `preview`: signed in, but never staff.
describe("access model", () => {
  it.each(["payload-locked-documents", "payload-migrations", "payload-kv"])(
    "closes %s to anonymous callers and every API-key role",
    async (slug) => {
      for (const operation of ["create", "read", "update", "delete"]) {
        const check = accessOf(slug, operation)
        expect(await check()).toBe(false)
        for (const role of API_KEY_ROLES) expect(await check(role)).toBe(false)
        expect(await check("editor")).toBe(true)
      }
    },
  )

  it("lets only admins manage users and reads others only for admins", async () => {
    for (const operation of ["create", "update", "delete"]) {
      const check = accessOf("users", operation)
      expect(await check()).toBe(false)
      for (const role of API_KEY_ROLES) expect(await check(role)).toBe(false)
      expect(await check("editor")).toBe(false)
      expect(await check("admin")).toBe(true)
    }
    const read = accessOf("users", "read")
    expect(await read()).toBe(false)
    expect(await read("preview")).toEqual({ id: { equals: 1 } })
    expect(await read("editor")).toEqual({ id: { equals: 1 } })
    expect(await read("admin")).toBe(true)
  })

  it("refuses the admin panel to every API-key role", async () => {
    const admin = accessOf("users", "admin")
    expect(await admin()).toBe(false)
    for (const role of API_KEY_ROLES) expect(await admin(role)).toBe(false)
    expect(await admin("editor")).toBe(true)
    expect(await admin("admin")).toBe(true)
  })

  it("lets only admins change roles and API keys", async () => {
    const users = collections.find((item) => item.slug === "users")
    if (!users) throw new Error("users collection is missing")
    for (const name of ["role", "enableAPIKey", "apiKey", "apiKeyIndex"]) {
      const field = users.flattenedFields.find((item) => item.name === name)
      for (const operation of ["create", "update"] as const) {
        const access = field?.access?.[operation]
        if (!access) throw new Error(`${name} has no ${operation} access`)
        expect(await access({ req: request("editor") })).toBe(false)
        expect(await access({ req: request("admin") })).toBe(true)
      }
    }
  })

  it("shows drafts to staff and the preview user only", async () => {
    const published = { _status: { equals: "published" } }
    const read = accessOf("pages", "read")
    const readVersions = accessOf("pages", "readVersions")
    for (const role of [undefined, "sync", "storefront"] as const) {
      expect(await read(role)).toEqual(published)
      expect(await readVersions(role)).toBe(false)
    }
    for (const role of ["preview", "editor", "admin"] as const) {
      expect(await read(role)).toBe(true)
      expect(await readVersions(role)).toBe(true)
    }
    for (const operation of ["create", "update", "delete"]) {
      const check = accessOf("pages", operation)
      expect(await check()).toBe(false)
      for (const role of API_KEY_ROLES) expect(await check(role)).toBe(false)
      expect(await check("editor")).toBe(true)
    }
  })

  it("makes media public to read and closed to write", async () => {
    expect(await accessOf("media", "read")()).toBe(true)
    for (const operation of ["create", "update", "delete"]) {
      const check = accessOf("media", operation)
      expect(await check()).toBe(false)
      for (const role of API_KEY_ROLES) expect(await check(role)).toBe(false)
      expect(await check("editor")).toBe(true)
    }
  })

  it("lets anyone read the theme but only staff change it", async () => {
    const theme = (await config).globals.find((item) => item.slug === "theme")
    const read = theme?.access.read
    const update = theme?.access.update
    if (!read || !update) throw new Error("theme has no read or update access")
    expect(await read({ req: request() })).toBe(true)
    expect(await update({ req: request() })).toBe(false)
    for (const role of API_KEY_ROLES) {
      expect(await update({ req: request(role) })).toBe(false)
    }
    expect(await update({ req: request("editor") })).toBe(true)
  })

  it("lets staff and the storefront key read the sign-in panel, and only staff change it", async () => {
    const panel = (await config).globals.find((item) => item.slug === "sign-in-panel")
    const read = panel?.access.read
    const update = panel?.access.update
    if (!read || !update) throw new Error("sign-in-panel has no read or update access")
    expect(await read({ req: request() })).toBe(false)
    for (const role of ["preview", "sync"] as const) {
      expect(await read({ req: request(role) })).toBe(false)
    }
    for (const role of ["storefront", "editor", "admin"] as const) {
      expect(await read({ req: request(role) })).toBe(true)
    }
    expect(await update({ req: request() })).toBe(false)
    for (const role of API_KEY_ROLES) {
      expect(await update({ req: request(role) })).toBe(false)
    }
    expect(await update({ req: request("editor") })).toBe(true)
  })
})

// ADR 0019 and docs/specs/content/catalog.md, "Access".
describe("catalog access", () => {
  const CATALOG = ["catalog-products", "catalog-categories", "catalog-collections"]

  const fieldAccess = (slug: string, name: string, operation: "create" | "update") => {
    const collection = collections.find((item) => item.slug === slug)
    const field = collection?.flattenedFields.find((item) => item.name === name)
    const access = field?.access?.[operation]
    if (!access) throw new Error(`${slug}.${name} has no ${operation} access`)
    return (role?: Role) => access({ req: request(role) })
  }

  it.each(CATALOG)("lets staff, sync and storefront read %s, nobody else", async (slug) => {
    const read = accessOf(slug, "read")
    for (const role of ["admin", "editor", "sync", "storefront"] as const) {
      expect(await read(role)).toBe(true)
    }
    expect(await read()).toBe(false)
    expect(await read("preview")).toBe(false)
  })

  it.each(CATALOG)("lets only sync create %s, and nobody delete it", async (slug) => {
    const create = accessOf(slug, "create")
    const remove = accessOf(slug, "delete")
    expect(await create("sync")).toBe(true)
    for (const role of [undefined, "admin", "editor", "preview", "storefront"] as const) {
      expect(await create(role)).toBe(false)
    }
    for (const role of [undefined, ...ROLES]) expect(await remove(role)).toBe(false)
  })

  it.each(CATALOG)("splits %s fields between sync and staff", async (slug) => {
    const update = accessOf(slug, "update")
    for (const role of ["sync", "editor", "admin"] as const) {
      expect(await update(role)).toBe(true)
    }
    for (const role of [undefined, "preview", "storefront"] as const) {
      expect(await update(role)).toBe(false)
    }
    for (const operation of ["create", "update"] as const) {
      const medusa = fieldAccess(slug, "handle", operation)
      const editor = fieldAccess(slug, "content", operation)
      expect(await medusa("sync")).toBe(true)
      expect(await medusa("editor")).toBe(false)
      expect(await medusa("admin")).toBe(false)
      expect(await editor("sync")).toBe(false)
    }
    expect(await fieldAccess(slug, "content", "update")("editor")).toBe(true)
    expect(await fieldAccess(slug, "content", "create")("editor")).toBe(false)
    expect(await fieldAccess(slug, "medusaId", "update")("sync")).toBe(false)
    expect(await fieldAccess(slug, "syncedAt", "update")("sync")).toBe(false)
  })
})

describe("content rules", () => {
  it.each([
    ["spring-sale", true],
    ["home", true],
    ["Spring", false],
    ["spring--sale", false],
    ["-sale", false],
    ["products", false],
    ["a".repeat(97), false],
  ])("slug %s valid: %s", (slug, valid) => {
    expect(validateSlug(slug) === true).toBe(valid)
  })

  it.each([
    ["/store", true],
    ["/products/shirt?colour=blue", true],
    ["#faq", true],
    ["https://example.com", true],
    ["mailto:sales@example.com", true],
    ["tel:+1 (555) 010-0000", true],
    ["http://example.com", false],
    ["//evil.example", false],
    ["/\\evil.example", false],
    ["javascript:alert(1)", false],
    ["store", false],
  ])("href %s valid: %s", (href, valid) => {
    expect(validateHref(href) === true).toBe(valid)
  })

  it("finds duplicate anchors", () => {
    expect(findDuplicateAnchor([{ anchorId: "faq" }, { anchorId: null }])).toBe(
      null,
    )
    expect(
      findDuplicateAnchor([{ anchorId: "faq" }, { anchorId: "faq" }]),
    ).toBe("faq")
  })

  it("refuses rich text outside the contract's node rules", () => {
    const doc = (node: Record<string, unknown>) => ({
      root: { type: "root", children: [node] },
    })
    expect(findRichTextProblem(doc({ type: "heading", tag: "h2" }))).toBe(null)
    expect(findRichTextProblem(doc({ type: "heading", tag: "h1" }))).not.toBe(
      null,
    )
    expect(
      findRichTextProblem(
        doc({ type: "autolink", fields: { url: "javascript:alert(1)" } }),
      ),
    ).not.toBe(null)
    expect(
      findRichTextProblem(
        doc({ type: "link", fields: { linkType: "internal", url: "/x" } }),
      ),
    ).not.toBe(null)
  })
})

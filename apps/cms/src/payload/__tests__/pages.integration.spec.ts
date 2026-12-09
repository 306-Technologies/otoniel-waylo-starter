// ADR 0017's CMS checks through Payload's REST handlers, on a fresh Postgres database
// migrated with the committed migrations. Needs DB_HOST, DB_PORT, DB_USERNAME and DB_PASSWORD.
import { randomBytes, randomUUID } from "crypto"

import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres"
import pg from "pg"
import type { Payload } from "payload"
import sharp from "sharp"
import { afterAll, beforeAll, describe, expect, it } from "vitest"

import type { Page } from "../payload-types"
import { catalogValidator, pageValidator } from "./contract"

const { DB_HOST, DB_PORT, DB_USERNAME, DB_PASSWORD } = process.env
const serverURL = `postgres://${encodeURIComponent(DB_USERNAME ?? "postgres")}:${encodeURIComponent(DB_PASSWORD ?? "")}@${DB_HOST ?? "localhost"}:${DB_PORT ?? "5432"}`
const database = `waylo_cms_test_${randomBytes(4).toString("hex")}`

let payload: Payload
let api: (path: string, init?: RequestInit) => Promise<Response>
let editorToken: string
let previewKey: string
let pageId: number
let previewUserId: number
// ADR 0019's API-key roles, which must get no more than anonymous callers here.
const CATALOG_ROLES = ["sync", "storefront"] as const
const catalogKeys: Record<(typeof CATALOG_ROLES)[number], string> = {
  sync: randomUUID(),
  storefront: randomUUID(),
}

const PUBLISHED_TITLE = "Spring sale"
const DRAFT_TITLE = "Unpublished draft title"
const SLUG = "spring-sale"

const query = (params: Record<string, string>) =>
  new URLSearchParams(params).toString()

const png = (width: number, height: number) =>
  sharp({
    create: { width, height, channels: 3, background: "#336699" },
  })
    .png()
    .toBuffer()

const paragraph = (text: string, extra: Record<string, unknown>[] = []) => ({
  root: {
    type: "root",
    format: "",
    indent: 0,
    version: 1,
    direction: null,
    children: [
      {
        type: "paragraph",
        format: "",
        indent: 0,
        version: 1,
        direction: null,
        children: [
          {
            type: "text",
            text,
            format: 1,
            version: 1,
            detail: 0,
            mode: "normal",
            style: "",
          },
          ...extra,
        ],
      },
    ],
  },
})

const linkNode = (url: string) => ({
  type: "link",
  version: 3,
  format: "",
  indent: 0,
  direction: null,
  fields: { url, newTab: false, linkType: "custom" },
  children: [
    {
      type: "text",
      text: "link",
      format: 0,
      version: 1,
      detail: 0,
      mode: "normal",
      style: "",
    },
  ],
})

const layout = (imageId: number) => [
  {
    blockType: "hero",
    background: "dark",
    eyebrow: "Business ordering",
    heading: "Everything your team orders",
    body: "Order for your company.",
    links: [
      { label: "Shop", href: "/store", appearance: "primary", newTab: false },
    ],
    image: imageId,
  },
  {
    blockType: "productRail",
    anchorId: "best-sellers",
    heading: "Best sellers",
    source: "products",
    productHandles: ["shorts", "t-shirt"],
    limit: 4,
  },
  {
    blockType: "productRail",
    heading: "Summer",
    source: "collection",
    collectionHandle: "summer",
    limit: 8,
    viewAll: { label: "View all", href: "/collections/summer" },
  },
  { blockType: "categoryGrid", style: "chips" },
  {
    blockType: "richText",
    width: "narrow",
    content: paragraph("Net 30 terms", [linkNode("https://example.com")]),
  },
  {
    blockType: "mediaText",
    heading: "Made to order",
    body: paragraph("Details"),
    image: imageId,
    imagePosition: "right",
    links: [],
  },
  {
    blockType: "ctaBand",
    background: "brand",
    heading: "Open an account",
    links: [
      {
        label: "Apply",
        href: "/account",
        appearance: "outline",
        newTab: false,
      },
    ],
  },
  {
    blockType: "featureGrid",
    items: [{ title: "Net 30" }, { title: "Quotes", body: "Ask for a price." }],
  },
  {
    blockType: "faq",
    anchorId: "faq",
    items: [{ question: "Can I pay by invoice?", answer: paragraph("Yes.") }],
  },
]

beforeAll(async () => {
  const admin = new pg.Client({ connectionString: `${serverURL}/postgres` })
  await admin.connect()
  await admin.query(`CREATE DATABASE "${database}"`)
  await admin.end()

  Object.assign(process.env, {
    PAYLOAD_DATABASE_URL: `${serverURL}/${database}`,
    PAYLOAD_SECRET: randomBytes(32).toString("hex"),
    PAYLOAD_SERVER_URL: "http://localhost:8001",
    // Run the committed migrations instead of a development schema push.
    PAYLOAD_MIGRATING: "true",
  })
  delete process.env.S3_BUCKET
  delete process.env.PAYLOAD_ALLOW_FIRST_USER

  const { getPayload, handleEndpoints } = await import("payload")
  const { default: config } = await import("../../payload.config")
  const { migrations } = await import("../migrations")
  payload = await getPayload({ config })
  // Payload types migration args as unknown; the generated files take the Postgres ones.
  await payload.db.migrate({
    migrations: migrations.map(({ name, up, down }) => ({
      name,
      up: (args: unknown) => up(args as MigrateUpArgs),
      down: (args: unknown) => down(args as MigrateDownArgs),
    })),
  })

  api = (path, init) =>
    handleEndpoints({
      config,
      request: new Request(`http://localhost:8001${path}`, init),
    })

  // Bootstrap the first admin the way an operator does, then everything else as a user.
  process.env.PAYLOAD_ALLOW_FIRST_USER = "true"
  const firstAdmin = await payload.create({
    collection: "users",
    data: {
      email: "admin@example.test",
      password: randomUUID(),
      role: "editor",
    },
  })
  delete process.env.PAYLOAD_ALLOW_FIRST_USER
  expect(firstAdmin.role).toBe("admin")

  const editorPassword = randomUUID()
  await payload.create({
    collection: "users",
    data: {
      email: "editor@example.test",
      password: editorPassword,
      role: "editor",
    },
    user: firstAdmin,
    overrideAccess: false,
  })
  const login = await payload.login({
    collection: "users",
    data: { email: "editor@example.test", password: editorPassword },
  })
  if (!login.token) throw new Error("editor login returned no token")
  editorToken = login.token

  previewKey = randomUUID()
  const previewUser = await payload.create({
    collection: "users",
    data: {
      email: "preview@example.test",
      password: randomBytes(32).toString("hex"),
      role: "preview",
      enableAPIKey: true,
      apiKey: previewKey,
    },
    user: firstAdmin,
    overrideAccess: false,
  })
  previewUserId = previewUser.id

  for (const role of CATALOG_ROLES) {
    await payload.create({
      collection: "users",
      data: {
        email: `${role}@example.test`,
        password: randomBytes(32).toString("hex"),
        role,
        enableAPIKey: true,
        apiKey: catalogKeys[role],
      },
      user: firstAdmin,
      overrideAccess: false,
    })
  }

  const editor = (
    await payload.find({
      collection: "users",
      where: { email: { equals: "editor@example.test" } },
    })
  ).docs[0]

  const buffer = await png(2400, 1200)
  const image = await payload.create({
    collection: "media",
    data: { alt: "A blue square" },
    file: {
      data: buffer,
      mimetype: "image/png",
      name: "private-name.png",
      size: buffer.length,
    },
    user: editor,
    overrideAccess: false,
  })

  const page = await payload.create({
    collection: "pages",
    data: {
      title: PUBLISHED_TITLE,
      slug: SLUG,
      _status: "published",
      seo: { description: "Sale", image: image.id, noIndex: false },
      layout: layout(image.id) as Page["layout"],
    },
    user: editor,
    overrideAccess: false,
  })
  pageId = page.id

  await payload.update({
    collection: "pages",
    id: pageId,
    data: { title: DRAFT_TITLE },
    draft: true,
    user: editor,
    overrideAccess: false,
  })

  await payload.create({
    collection: "pages",
    data: {
      title: "Bare",
      slug: "bare",
      _status: "published",
      seo: { noIndex: false },
    },
    user: editor,
    overrideAccess: false,
  })
}, 120_000)

afterAll(async () => {
  // Dropping the database ends Payload's idle connections; ignore those errors.
  // The adapter has its own copy of pg, so check the shape rather than instanceof.
  const pool: unknown = payload ? Reflect.get(payload.db, "pool") : undefined
  if (pool && typeof pool === "object" && "on" in pool) {
    ;(pool as Pick<pg.Pool, "on">).on("error", () => {})
  }
  await payload?.destroy()
  const admin = new pg.Client({ connectionString: `${serverURL}/postgres` })
  await admin.connect()
  await admin.query(`DROP DATABASE IF EXISTS "${database}" WITH (FORCE)`)
  await admin.end()
})

describe("the migrated schema", () => {
  it("serves the theme with its logos", async () => {
    const res = await api("/api/globals/theme?depth=1")
    // The read selects every theme column, so a skipped migration fails here with a 500.
    expect(res.status).toBe(200)
    // Payload returns an unset group as {}, not with null fields.
    expect(await res.json()).toMatchObject({ logo: {}, icon: {} })
  })
})

describe("pages over REST", () => {
  it("returns published pages that match the contract", async () => {
    const validate = pageValidator()
    for (const slug of [SLUG, "bare"]) {
      const response = await api(
        `/api/pages?${query({ "where[slug][equals]": slug, depth: "1", limit: "1" })}`,
      )
      expect(response.status).toBe(200)
      const { docs } = (await response.json()) as { docs: Page[] }
      expect(docs).toHaveLength(1)
      expect(validate(docs[0]), JSON.stringify(validate.errors)).toBe(true)
    }
  })

  it("never shows anonymous callers a draft", async () => {
    const paths = [
      `/api/pages?${query({ draft: "true", "where[slug][equals]": SLUG })}`,
      `/api/pages/${pageId}?${query({ draft: "true" })}`,
      `/api/pages?${query({ "where[_status][equals]": "draft" })}`,
      `/api/pages/count?${query({ draft: "true" })}`,
      `/api/pages?${query({ draft: "true", "where[title][equals]": DRAFT_TITLE })}`,
    ]
    for (const path of paths) {
      const text = await (await api(path)).text()
      expect(text, path).not.toContain(DRAFT_TITLE)
    }
    const count = (await (
      await api(
        `/api/pages/count?${query({ draft: "true", "where[title][equals]": DRAFT_TITLE })}`,
      )
    ).json()) as { totalDocs: number }
    expect(count.totalDocs).toBe(0)
  })

  it("refuses anonymous version reads", async () => {
    expect((await api("/api/pages/versions")).status).toBe(403)
    const { docs } = (await payload.findVersions({
      collection: "pages",
      limit: 1,
    })) as {
      docs: { id: number | string }[]
    }
    expect((await api(`/api/pages/versions/${docs[0].id}`)).status).toBe(403)
  })

  it("gives the preview key drafts but no writes", async () => {
    const headers = { Authorization: `users API-Key ${previewKey}` }
    const draft = await api(
      `/api/pages/${pageId}?${query({ draft: "true" })}`,
      { headers },
    )
    expect(((await draft.json()) as Page).title).toBe(DRAFT_TITLE)

    const patch = await api(`/api/pages/${pageId}`, {
      method: "PATCH",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Changed by preview" }),
    })
    expect(patch.status).toBe(403)
  })
})

describe.each(CATALOG_ROLES)(
  "the %s key over REST",
  (role) => {
    const headers = () => ({
      Authorization: `users API-Key ${catalogKeys[role]}`,
    })
    const json = () => ({ ...headers(), "Content-Type": "application/json" })

    it("sees published pages only, and no versions", async () => {
      const draft = await api(
        `/api/pages/${pageId}?${query({ draft: "true" })}`,
        { headers: headers() },
      )
      expect(await draft.text()).not.toContain(DRAFT_TITLE)
      const drafts = await api(
        `/api/pages?${query({ draft: "true", "where[slug][equals]": SLUG })}`,
        { headers: headers() },
      )
      expect(await drafts.text()).not.toContain(DRAFT_TITLE)
      const published = await api(
        `/api/pages?${query({ "where[slug][equals]": SLUG })}`,
        { headers: headers() },
      )
      const listed = (await published.json()) as { docs: Page[] }
      expect(listed.docs.map((doc) => doc.title)).toEqual([PUBLISHED_TITLE])
      expect(
        (await api("/api/pages/versions", { headers: headers() })).status,
      ).toBe(403)
    })

    it("can't change pages, media or the theme", async () => {
      const page = await api(`/api/pages/${pageId}`, {
        method: "PATCH",
        headers: json(),
        body: JSON.stringify({ title: `Changed by ${role}` }),
      })
      expect(page.status, "page").toBe(403)
      const theme = await api("/api/globals/theme", {
        method: "POST",
        headers: json(),
        body: JSON.stringify({ mode: "dark" }),
      })
      expect(theme.status, "theme").toBe(403)
      // A real file, so the request reaches the access check (a file-less create is refused
      // earlier by the media hook).
      const form = new FormData()
      form.append(
        "file",
        new Blob([await png(8, 8)], { type: "image/png" }),
        "x.png",
      )
      form.append("_payload", JSON.stringify({ alt: "x" }))
      const media = await api("/api/media", {
        method: "POST",
        headers: headers(),
        body: form,
      })
      expect(media.status, "media").toBe(403)
    })

    it("can't use the admin panel, users or Payload's own collections", async () => {
      const accessRes = await api("/api/access", { headers: headers() })
      expect(accessRes.status, "access").toBe(200)
      const access = (await accessRes.json()) as { canAccessAdmin?: boolean }
      // Payload leaves the flag out when access is refused.
      expect(access.canAccessAdmin === true).toBe(false)
      const user = await api("/api/users", {
        method: "POST",
        headers: json(),
        body: JSON.stringify({
          email: `${role}-made@example.test`,
          password: randomUUID(),
        }),
      })
      expect(user.status).toBe(403)
      expect(
        (await api("/api/payload-locked-documents", { headers: headers() }))
          .status,
      ).toBe(403)
    })
  },
)

describe("users over REST", () => {
  it("refuses anonymous user reads and first-user signup", async () => {
    expect((await api("/api/users")).status).toBe(403)
    const register = await api("/api/users/first-register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "intruder@example.test",
        password: randomUUID(),
      }),
    })
    expect(register.status).toBe(403)
  })

  it("answers forgot-password the same for unknown emails", async () => {
    const ask = (email: string) =>
      api("/api/users/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      })
    const known = await ask("editor@example.test")
    const unknown = await ask("nobody@example.test")
    expect(known.status).toBe(unknown.status)
    expect(await known.text()).toBe(await unknown.text())
  })

  it("refuses the preview key on user writes and other users", async () => {
    const headers = { Authorization: `users API-Key ${previewKey}` }
    const created = await api("/api/users", {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ email: "x@example.test", password: randomUUID() }),
    })
    expect(created.status).toBe(403)

    const list = (await (await api("/api/users", { headers })).json()) as {
      docs: { id: number; apiKey?: unknown }[]
    }
    expect(list.docs.map((user) => user.id)).toEqual([previewUserId])
    expect(list.docs[0].apiKey).toBeUndefined()

    // Payload leaves false permissions out of the response.
    const canAccessAdmin = async (authorization: string) =>
      (
        (await (
          await api("/api/access", {
            headers: { Authorization: authorization },
          })
        ).json()) as {
          canAccessAdmin?: boolean
        }
      ).canAccessAdmin === true
    expect(await canAccessAdmin(headers.Authorization)).toBe(false)
    expect(await canAccessAdmin(`JWT ${editorToken}`)).toBe(true)
  })

  it("closes Payload's own collections to anonymous callers and the preview key", async () => {
    const preview = { Authorization: `users API-Key ${previewKey}` }
    expect((await api("/api/payload-locked-documents")).status).toBe(403)
    expect(
      (await api("/api/payload-locked-documents", { headers: preview })).status,
    ).toBe(403)
    const lock = await api("/api/payload-locked-documents", {
      method: "POST",
      headers: { ...preview, "Content-Type": "application/json" },
      body: JSON.stringify({ globalSlug: "theme" }),
    })
    expect(lock.status).toBe(403)
    // payload-migrations has no REST endpoints at all.
    expect((await api("/api/payload-migrations")).status).not.toBe(200)
    expect(
      (await api("/api/payload-migrations", { headers: preview })).status,
    ).not.toBe(200)
  })

  it("stops editors changing their own role", async () => {
    const headers = {
      Authorization: `JWT ${editorToken}`,
      "Content-Type": "application/json",
    }
    const me = (await (await api("/api/users/me", { headers })).json()) as {
      user: { id: number }
    }
    const patch = await api(`/api/users/${me.user.id}`, {
      method: "PATCH",
      headers,
      body: JSON.stringify({ role: "admin" }),
    })
    expect(patch.status).toBe(403)
    const user = await payload.findByID({ collection: "users", id: me.user.id })
    expect(user.role).toBe("editor")
  })
})

describe("writes the CMS refuses", () => {
  const editorHeaders = () => ({
    Authorization: `JWT ${editorToken}`,
    "Content-Type": "application/json",
  })

  const createPage = (data: Record<string, unknown>) =>
    api("/api/pages", {
      method: "POST",
      headers: editorHeaders(),
      body: JSON.stringify({
        title: "Test",
        slug: `test-${randomBytes(3).toString("hex")}`,
        ...data,
      }),
    })

  it("refuses reserved and malformed slugs", async () => {
    expect((await createPage({ slug: "checkout" })).status).toBe(400)
    expect((await createPage({ slug: "Not A Slug" })).status).toBe(400)
  })

  it("refuses links outside the allowlist", async () => {
    const hero = (href: string) => ({
      layout: [
        {
          blockType: "hero",
          heading: "Hi",
          links: [{ label: "Go", href, appearance: "primary" }],
        },
      ],
    })
    expect((await createPage(hero("http://example.com"))).status).toBe(400)
    expect((await createPage(hero("//evil.example"))).status).toBe(400)
    expect((await createPage(hero("/store"))).status).toBe(201)

    const rich = (url: string) => ({
      layout: [
        {
          blockType: "richText",
          width: "narrow",
          content: paragraph("x", [linkNode(url)]),
        },
      ],
    })
    expect((await createPage(rich("javascript:alert(1)"))).status).toBe(400)
  })

  it("refuses more than 24 category handles", async () => {
    const handles = Array.from({ length: 25 }, (_, index) => `c${index}`)
    const response = await createPage({
      layout: [
        { blockType: "categoryGrid", style: "chips", categoryHandles: handles },
      ],
    })
    expect(response.status).toBe(400)
  })

  it("refuses duplicate anchors on a page", async () => {
    const response = await createPage({
      layout: [
        { blockType: "featureGrid", anchorId: "same", items: [{ title: "A" }] },
        { blockType: "featureGrid", anchorId: "same", items: [{ title: "B" }] },
      ],
    })
    expect(response.status).toBe(400)
  })

  it("refuses uploads over the size limit", async () => {
    const form = new FormData()
    form.append(
      "file",
      new Blob([Buffer.alloc(11 * 1024 * 1024)], { type: "image/png" }),
      "big.png",
    )
    form.append("_payload", JSON.stringify({ alt: "Big" }))
    const response = await api("/api/media", {
      method: "POST",
      headers: { Authorization: `JWT ${editorToken}` },
      body: form,
    })
    expect(response.status).toBe(413)
    expect((await payload.count({ collection: "media" })).totalDocs).toBe(1)
  })

  it("refuses SVG uploads and gives files random names", async () => {
    const svg = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
    )
    for (const file of [
      { name: "logo.svg", type: "image/svg+xml" },
      { name: "logo.png", type: "image/png" },
    ]) {
      const form = new FormData()
      form.append("file", new Blob([svg], { type: file.type }), file.name)
      form.append("_payload", JSON.stringify({ alt: "Logo" }))
      const response = await api("/api/media", {
        method: "POST",
        headers: { Authorization: `JWT ${editorToken}` },
        body: form,
      })
      expect(response.status, file.name).toBe(400)
    }

    const { docs } = await payload.find({ collection: "media" })
    expect(docs).toHaveLength(1)
    expect(docs[0].filename).toMatch(/^[0-9a-f-]{36}\.png$/)
    expect(docs[0].url).not.toContain("private-name")
  })

  it("refuses media created from a URL instead of an uploaded file", async () => {
    const response = await api("/api/media", {
      method: "POST",
      headers: {
        Authorization: `JWT ${editorToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        alt: "Remote",
        filename: "chosen-name.png",
        url: "https://example.com/image.png",
      }),
    })
    expect(response.status).toBe(400)
    expect(JSON.stringify(await response.json())).toContain(
      "Upload an image file.",
    )
    expect((await payload.count({ collection: "media" })).totalDocs).toBe(1)
  })

  it("refuses to duplicate media", async () => {
    const { docs } = await payload.find({ collection: "media" })
    const response = await api(`/api/media/${docs[0].id}/duplicate`, {
      method: "POST",
      headers: {
        Authorization: `JWT ${editorToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        alt: "Remote",
        filename: "chosen-name.png",
        url: "https://example.com/image.png",
      }),
    })
    // `disableDuplicate` removes the route, so Payload never reads the body's `url`.
    expect(response.status).toBe(404)
    expect((await payload.count({ collection: "media" })).totalDocs).toBe(1)
  })
})

// ADR 0019's catalog: written by the sync key, read by the storefront key, edited by staff in
// their own fields only, never deleted, and an older sync write never rolls a document back.
describe("the catalog over REST", () => {
  const sync = { Authorization: `users API-Key ${catalogKeys.sync}` }
  const storefront = { Authorization: `users API-Key ${catalogKeys.storefront}` }
  const asJson = (auth: Record<string, string>) => ({
    ...auth,
    "Content-Type": "application/json",
  })
  const byMedusaId = `/api/catalog-products?${query({ "where[medusaId][equals]": "prod_01" })}`
  type Product = { id: number; title: string; syncedAt?: string; highlights?: { text: string }[] }
  let productId: number

  const stored = async (): Promise<Product> =>
    (await (await api(`/api/catalog-products/${productId}`, { headers: sync })).json()) as Product

  it("lets the sync key create a product, without editor fields", async () => {
    const res = await api("/api/catalog-products", {
      method: "POST",
      headers: asJson(sync),
      body: JSON.stringify({
        medusaId: "prod_01",
        medusaUpdatedAt: "2026-11-12T10:00:00.000Z",
        handle: "shirt",
        title: "Shirt",
        status: "published",
        highlights: [{ text: "Sent by sync" }],
      }),
    })
    expect(res.status).toBe(201)
    const { doc } = (await res.json()) as { doc: Product }
    productId = doc.id
    expect(doc.syncedAt).toBeTruthy()
    expect(doc.highlights ?? []).toEqual([])
  })

  it("lets editors add content but never change Medusa fields", async () => {
    const res = await api(`/api/catalog-products/${productId}`, {
      method: "PATCH",
      headers: asJson({ Authorization: `JWT ${editorToken}` }),
      body: JSON.stringify({ title: "Renamed by editor", highlights: [{ text: "Soft" }] }),
    })
    expect(res.status).toBe(200)
    const doc = await stored()
    expect(doc.title).toBe("Shirt")
    expect(doc.highlights?.map((row) => row.text)).toEqual(["Soft"])
  })

  it("ignores an older sync write and still answers 200", async () => {
    const res = await api(byMedusaId, {
      method: "PATCH",
      headers: asJson(sync),
      body: JSON.stringify({ medusaUpdatedAt: "2026-11-12T09:00:00.000Z", title: "Stale" }),
    })
    expect(res.status).toBe(200)
    expect((await stored()).title).toBe("Shirt")
  })

  it("applies a newer sync write and keeps editor content", async () => {
    const res = await api(byMedusaId, {
      method: "PATCH",
      headers: asJson(sync),
      body: JSON.stringify({ medusaUpdatedAt: "2026-11-12T11:00:00.000Z", title: "Shirt v2" }),
    })
    expect(res.status).toBe(200)
    const doc = await stored()
    expect(doc.title).toBe("Shirt v2")
    expect(doc.highlights?.map((row) => row.text)).toEqual(["Soft"])
  })

  it("refuses sync writes without a usable medusaUpdatedAt", async () => {
    const future = new Date(Date.now() + 60 * 60 * 1000).toISOString()
    for (const body of [
      { title: "No time" },
      { medusaUpdatedAt: "not a date", title: "Bad time" },
      { medusaUpdatedAt: future, title: "Future time" },
    ]) {
      const res = await api(byMedusaId, {
        method: "PATCH",
        headers: asJson(sync),
        body: JSON.stringify(body),
      })
      expect(res.status, JSON.stringify(body)).toBe(400)
    }
    expect((await stored()).title).toBe("Shirt v2")
  })

  it("never changes medusaId or syncedAt from a request", async () => {
    const before = await stored()
    const res = await api(byMedusaId, {
      method: "PATCH",
      headers: asJson(sync),
      body: JSON.stringify({
        medusaUpdatedAt: "2026-11-12T11:00:00.000Z",
        medusaId: "prod_other",
        syncedAt: "2000-01-01T00:00:00.000Z",
      }),
    })
    const after = (await (
      await api(`/api/catalog-products/${productId}`, { headers: sync })
    ).json()) as Product & { medusaId: string }
    expect(res.status).toBe(200)
    expect(after.medusaId).toBe("prod_01")
    expect(Date.parse(after.syncedAt ?? "")).toBeGreaterThanOrEqual(
      Date.parse(before.syncedAt ?? ""),
    )
  })

  it("keeps Medusa fields from staff updates by where, and has no duplicate", async () => {
    const res = await api(byMedusaId, {
      method: "PATCH",
      headers: asJson({ Authorization: `JWT ${editorToken}` }),
      body: JSON.stringify({ title: "Bulk rename" }),
    })
    expect(res.status).toBe(200)
    expect((await stored()).title).toBe("Shirt v2")
    const duplicate = await api(`/api/catalog-products/${productId}/duplicate`, {
      method: "POST",
      headers: asJson(sync),
      body: "{}",
    })
    expect(duplicate.status).toBe(404)
  })

  it("lets the storefront key read but not write", async () => {
    const read = await api(byMedusaId, { headers: storefront })
    expect(read.status).toBe(200)
    const create = await api("/api/catalog-products", {
      method: "POST",
      headers: asJson(storefront),
      body: JSON.stringify({ medusaId: "prod_02", medusaUpdatedAt: "2026-11-12T10:00:00.000Z" }),
    })
    expect(create.status).toBe(403)
  })

  // The storefront's read (docs/specs/content/catalog.md, "Reading") of a product with every
  // field set, and of its category and collection, checked against catalog.v1.json.
  it("serves products, categories and collections in the contract's shape", async () => {
    const created = async (slug: string, body: Record<string, unknown>) => {
      const res = await api(`/api/${slug}`, {
        method: "POST",
        headers: asJson(sync),
        body: JSON.stringify({ medusaUpdatedAt: "2026-11-12T10:00:00.000Z", ...body }),
      })
      expect(res.status, slug).toBe(201)
      return ((await res.json()) as { doc: { id: number } }).doc.id
    }
    const categoryId = await created("catalog-categories", {
      medusaId: "pcat_01",
      handle: "shirts",
      name: "Shirts",
    })
    const collectionId = await created("catalog-collections", {
      medusaId: "pcol_01",
      handle: "summer",
      title: "Summer",
    })
    const linked = await api(byMedusaId, {
      method: "PATCH",
      headers: asJson(sync),
      body: JSON.stringify({
        medusaUpdatedAt: "2026-11-12T12:00:00.000Z",
        options: [
          { medusaId: "opt_01", title: "Size", values: [{ medusaId: "optval_01", value: "M" }] },
        ],
        variants: [
          { medusaId: "variant_01", title: "M", sku: "SHIRT-M", optionValueIds: ["optval_01"] },
        ],
        categories: [categoryId],
        collection: collectionId,
      }),
    })
    expect(linked.status).toBe(200)
    const imageId = (await payload.find({ collection: "media", limit: 1 })).docs[0].id
    const enriched = await api(`/api/catalog-products/${productId}`, {
      method: "PATCH",
      headers: asJson({ Authorization: `JWT ${editorToken}` }),
      body: JSON.stringify({
        content: paragraph("Made to last."),
        gallery: [{ image: imageId }],
        seo: { title: "Shirt", image: imageId },
      }),
    })
    expect(enriched.status).toBe(200)

    const read = async (slug: string, medusaId: string) => {
      const res = await api(
        `/api/${slug}?${query({
          "where[medusaId][in]": medusaId,
          locale: "en",
          "fallback-locale": "en",
          depth: "1",
          limit: "100",
        })}`,
        { headers: storefront },
      )
      expect(res.status, slug).toBe(200)
      const { docs } = (await res.json()) as { docs: unknown[] }
      expect(docs, slug).toHaveLength(1)
      return docs[0]
    }
    for (const [entity, slug, medusaId] of [
      ["product", "catalog-products", "prod_01"],
      ["category", "catalog-categories", "pcat_01"],
      ["collection", "catalog-collections", "pcol_01"],
    ] as const) {
      const doc = await read(slug, medusaId)
      const validate = catalogValidator(entity)
      expect(validate(doc), `${entity}: ${JSON.stringify(validate.errors)}`).toBe(true)
    }
    expect(await read("catalog-products", "prod_01")).toMatchObject({
      categories: [{ medusaId: "pcat_01", name: "Shirts" }],
      collection: { medusaId: "pcol_01" },
      gallery: [{ image: { id: imageId } }],
      variants: [{ optionValueIds: ["optval_01"] }],
    })
  })

  it("refuses anonymous callers, the preview key and every delete", async () => {
    const preview = { Authorization: `users API-Key ${previewKey}` }
    for (const headers of [{}, preview]) {
      const res = await api("/api/catalog-products", { headers })
      expect(res.status).toBe(403)
    }
    for (const headers of [sync, { Authorization: `JWT ${editorToken}` }]) {
      const res = await api(`/api/catalog-products/${productId}`, { method: "DELETE", headers })
      expect(res.status).toBe(403)
    }
    const editorCreate = await api("/api/catalog-categories", {
      method: "POST",
      headers: asJson({ Authorization: `JWT ${editorToken}` }),
      body: JSON.stringify({ medusaId: "pcat_01", medusaUpdatedAt: "2026-11-12T10:00:00.000Z" }),
    })
    expect(editorCreate.status).toBe(403)
  })
})

describe("catalog pickers in page blocks", () => {
  const sync = { Authorization: `users API-Key ${catalogKeys.sync}` }
  const asJson = (auth: Record<string, string>) => ({
    ...auth,
    "Content-Type": "application/json",
  })
  const editor = () => ({ Authorization: `JWT ${editorToken}` })
  const ids: Record<string, number> = {}

  const synced = async (slug: string, body: Record<string, unknown>) => {
    const res = await api(`/api/${slug}`, {
      method: "POST",
      headers: asJson(sync),
      body: JSON.stringify({
        medusaUpdatedAt: "2026-11-12T10:00:00.000Z",
        ...body,
      }),
    })
    expect(res.status, slug).toBe(201)
    return ((await res.json()) as { doc: { id: number } }).doc.id
  }

  const syncUpdate = async (
    slug: string,
    medusaId: string,
    body: Record<string, unknown>,
  ) => {
    const res = await api(
      `/api/${slug}?${query({ "where[medusaId][equals]": medusaId })}`,
      {
        method: "PATCH",
        headers: asJson(sync),
        body: JSON.stringify(body),
      },
    )
    expect(res.status, slug).toBe(200)
  }

  const createPage = (layout: Record<string, unknown>[]) =>
    api("/api/pages", {
      method: "POST",
      headers: asJson(editor()),
      body: JSON.stringify({
        title: "Picks",
        slug: `picks-${randomBytes(3).toString("hex")}`,
        _status: "published",
        layout,
      }),
    })

  const readLayout = async (id: number) => {
    const res = await api(`/api/pages/${id}?${query({ depth: "1" })}`, {
      headers: editor(),
    })
    expect(res.status).toBe(200)
    return ((await res.json()) as Page).layout ?? []
  }

  beforeAll(async () => {
    ids.collection = await synced("catalog-collections", {
      medusaId: "pcol_pick",
      handle: "winter",
      title: "Winter",
    })
    ids.category = await synced("catalog-categories", {
      medusaId: "pcat_pick",
      handle: "pants",
      name: "Pants",
    })
    ids.first = await synced("catalog-products", {
      medusaId: "prod_pick_a",
      handle: "pick-a",
      title: "Pick A",
      status: "published",
    })
    ids.second = await synced("catalog-products", {
      medusaId: "prod_pick_b",
      handle: "pick-b",
      title: "Pick B",
      status: "published",
    })
  })

  it("fills handles from picks, in picked order, and keeps picks as ids", async () => {
    const res = await createPage([
      {
        blockType: "productRail",
        heading: "Picked",
        source: "products",
        products: [ids.second, ids.first],
        limit: 4,
      },
      {
        blockType: "productRail",
        heading: "Collection",
        source: "collection",
        collection: ids.collection,
        limit: 4,
      },
      { blockType: "categoryGrid", style: "chips", categories: [ids.category] },
    ])
    expect(res.status).toBe(201)
    const pageWithPicks = ((await res.json()) as { doc: Page }).doc
    ids.page = pageWithPicks.id

    const [products, collection, grid] = await readLayout(ids.page)
    expect(products).toMatchObject({
      productHandles: ["pick-b", "pick-a"],
      products: [ids.second, ids.first],
    })
    expect(collection).toMatchObject({
      collectionHandle: "winter",
      collection: ids.collection,
    })
    expect(grid).toMatchObject({
      categoryHandles: ["pants"],
      categories: [ids.category],
    })

    const published = await api(
      `/api/pages?${query({ "where[id][equals]": String(ids.page), depth: "1" })}`,
    )
    const { docs } = (await published.json()) as { docs: unknown[] }
    expect(
      pageValidator()(docs[0]),
      JSON.stringify(pageValidator().errors),
    ).toBe(true)
  })

  it("follows a handle renamed by sync without re-saving the page", async () => {
    await syncUpdate("catalog-collections", "pcol_pick", {
      medusaUpdatedAt: "2026-11-12T11:00:00.000Z",
      handle: "winter-2027",
    })
    const [, collection] = await readLayout(ids.page)
    expect(collection).toMatchObject({ collectionHandle: "winter-2027" })
  })

  it("refuses archived records and a rail with nothing picked", async () => {
    await syncUpdate("catalog-products", "prod_pick_a", {
      medusaUpdatedAt: "2026-11-12T11:00:00.000Z",
      archived: true,
    })
    const rail = (extra: Record<string, unknown>) => ({
      blockType: "productRail",
      heading: "Rail",
      source: "products",
      limit: 4,
      ...extra,
    })
    expect((await createPage([rail({ products: [ids.first] })])).status).toBe(
      400,
    )
    expect((await createPage([rail({})])).status).toBe(400)
    expect((await createPage([rail({ products: [ids.second] })])).status).toBe(
      201,
    )
  })

  // A re-save leaves `viewAll` out, as non-staff readers get it as null (the contract's shape),
  // which Payload's group field can't take as input.
  const updateLayout = (id: number, layout: object[]) =>
    api(`/api/pages/${id}`, {
      method: "PATCH",
      headers: asJson(editor()),
      body: JSON.stringify({
        layout: layout.map((row) =>
          Object.fromEntries(Object.entries(row).filter(([key]) => key !== "viewAll")),
        ),
      }),
    })

  const savedPage = async (layout: Record<string, unknown>[]) => {
    const res = await createPage(layout)
    expect(res.status).toBe(201)
    const { id } = ((await res.json()) as { doc: Page }).doc
    return { id, layout: await readLayout(id) }
  }

  it("clears handles a removed pick filled, as the admin form sends them", async () => {
    const grid = await savedPage([
      { blockType: "categoryGrid", style: "chips", categories: [ids.category] },
    ])
    const [gridRow] = grid.layout
    expect((await updateLayout(grid.id, [{ ...gridRow, categories: [] }])).status).toBe(200)
    expect((await readLayout(grid.id))[0]).toMatchObject({ categoryHandles: [] })

    const rail = await savedPage([
      {
        blockType: "productRail",
        heading: "Collection",
        source: "collection",
        collection: ids.collection,
        limit: 4,
      },
    ])
    const [railRow] = rail.layout
    expect((await updateLayout(rail.id, [{ ...railRow, collection: null }])).status).toBe(400)
  })

  it("gives staff an empty viewAll as a group and everyone else null", async () => {
    const { id, layout: staffLayout } = await savedPage([
      {
        blockType: "productRail",
        heading: "No link",
        source: "collection",
        collection: ids.collection,
        limit: 4,
      },
    ])
    // The admin edit view builds its form from these reads; a null group crashes it.
    expect(staffLayout[0]).toHaveProperty("viewAll", expect.any(Object))
    const local = await payload.findByID({ collection: "pages", id, depth: 0 })
    expect(local.layout?.[0]).toHaveProperty("viewAll", null)

    const res = await api(`/api/pages/${id}`)
    expect(res.status).toBe(200)
    expect(((await res.json()) as Page).layout?.[0]).toHaveProperty("viewAll", null)
  })

  it("keeps typed handles on a page without picks, and picks win over typed handles", async () => {
    const legacy = await savedPage([
      {
        blockType: "productRail",
        heading: "Typed",
        source: "collection",
        collectionHandle: "typed-before",
        limit: 4,
      },
    ])
    expect(legacy.layout[0]).toMatchObject({ collectionHandle: "typed-before" })
    expect((await updateLayout(legacy.id, legacy.layout)).status).toBe(200)
    expect((await readLayout(legacy.id))[0]).toMatchObject({ collectionHandle: "typed-before" })

    const both = await savedPage([
      {
        blockType: "productRail",
        heading: "Both",
        source: "collection",
        collection: ids.collection,
        collectionHandle: "typed-other",
        limit: 4,
      },
    ])
    expect(both.layout[0]).toMatchObject({ collectionHandle: "winter-2027" })
  })

  it("only lets published products be picked, and drops a product moved back to draft", async () => {
    ids.draft = await synced("catalog-products", {
      medusaId: "prod_pick_draft",
      handle: "pick-draft",
      title: "Pick draft",
      status: "draft",
    })
    const rail = (products: number[]) => ({
      blockType: "productRail",
      heading: "Rail",
      source: "products",
      limit: 4,
      products,
    })
    expect((await createPage([rail([ids.draft])])).status).toBe(400)

    ids.later = await synced("catalog-products", {
      medusaId: "prod_pick_later",
      handle: "pick-later",
      title: "Pick later",
      status: "published",
    })
    const page = await savedPage([rail([ids.later, ids.second])])
    expect(page.layout[0]).toMatchObject({ productHandles: ["pick-later", "pick-b"] })
    const only = await savedPage([rail([ids.later])])
    await syncUpdate("catalog-products", "prod_pick_later", {
      medusaUpdatedAt: "2026-11-12T11:00:00.000Z",
      status: "draft",
      handle: "pick-later-renamed",
    })
    expect((await readLayout(page.id))[0]).toMatchObject({ productHandles: ["pick-b"] })

    // Every pick unpublished: an empty list, which the contract allows and the storefront skips.
    const published = await api(
      `/api/pages?${query({ "where[id][equals]": String(only.id), depth: "1" })}`,
    )
    const [doc] = ((await published.json()) as { docs: Page[] }).docs
    expect(doc?.layout?.[0]).toMatchObject({ productHandles: [] })
    const validate = pageValidator()
    expect(validate(doc), JSON.stringify(validate.errors)).toBe(true)
  })

  it("fills handles for live preview data that isn't saved yet", async () => {
    const res = await api(`/api/pages/${ids.page}`, {
      method: "POST",
      headers: {
        Authorization: `users API-Key ${previewKey}`,
        "Content-Type": "application/json",
        "X-Payload-HTTP-Method-Override": "GET",
      },
      body: JSON.stringify({
        data: {
          id: ids.page,
          title: "Picks",
          layout: [
            {
              blockType: "productRail",
              heading: "Preview",
              source: "products",
              products: [ids.second],
              limit: 4,
            },
          ],
        },
        depth: 1,
        draft: true,
      }),
    })
    expect(res.status).toBe(200)
    const { layout } = (await res.json()) as Page
    expect(layout?.[0]).toMatchObject({ productHandles: ["pick-b"] })
  })

  it("never lets anonymous readers reach catalog documents through picks", async () => {
    const pages = async (params: Record<string, string>) =>
      api(`/api/pages?${query({ "where[id][equals]": String(ids.page), ...params })}`)

    const deep = await pages({ depth: "5" })
    expect(deep.status).toBe(200)
    const [doc] = ((await deep.json()) as { docs: Page[] }).docs
    expect(doc?.layout?.[0]).toMatchObject({ products: [ids.second, ids.first] })
    expect(doc?.layout?.[1]).toMatchObject({ collection: ids.collection })

    const refused: Record<string, string>[] = [
      { "where[layout.products.title][like]": "Pick" },
      { "where[layout.collection.handle][equals]": "winter-2027" },
      { sort: "layout.products.title" },
    ]
    for (const params of refused) {
      const res = await pages(params)
      // Payload refuses a path through a collection the caller can't read.
      expect(res.status, JSON.stringify(params)).toBe(400)
    }
  })
})

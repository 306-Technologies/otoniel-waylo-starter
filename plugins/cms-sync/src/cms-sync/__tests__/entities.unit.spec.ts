import { readFileSync } from "fs"
import path from "path"
import { archiveDocument, upsertDocument } from "../documents"
import {
  ENTITY_NAMES,
  SYNC_ENTITIES,
  SYNC_EVENT_NAMES,
  syncEntity,
  type PayloadIdOf,
} from "../entities"

const CATALOG_SPEC = path.resolve(
  __dirname,
  "../../../../../docs/specs/content/catalog.md",
)
const readAt = new Date("2026-11-12T10:00:00.000Z")
const payloadIds: Record<string, number> = {
  pcat_01: 7,
  pcat_02: 8,
  pcol_01: 9,
}
const payloadIdOf: PayloadIdOf = (_entity, medusaId) =>
  payloadIds[medusaId] ?? null

describe("synced entities", () => {
  // The contract's table names each event in full once, then `.updated`-style short forms that
  // share the last full name's prefix.
  it("listens to exactly the events in the catalog contract", () => {
    const spec = readFileSync(CATALOG_SPEC, "utf8")
    const table = spec.slice(
      spec.indexOf("| Payload slug"),
      spec.indexOf("Event names are"),
    )
    const named = new Set<string>()
    let prefix = ""
    for (const [, name, action] of table.matchAll(
      /`([a-z-]+)?\.(created|updated|deleted)`/g,
    )) {
      if (name) prefix = name
      named.add(`${prefix}.${action}`)
    }
    expect([...SYNC_EVENT_NAMES].sort()).toEqual([...named].sort())
  })

  it("orders a full sync so linked entities come first", () => {
    expect(SYNC_ENTITIES.map((entity) => entity.name)).toEqual([
      "category",
      "collection",
      "product",
    ])
  })

  it("maps a product with options, variants and links", () => {
    const product = syncEntity("product")
    const record = {
      id: "prod_01",
      handle: "shirt",
      title: "Shirt",
      subtitle: null,
      description: "Plain.",
      status: "published",
      options: [
        {
          id: "opt_01",
          title: "Size",
          values: [{ id: "optval_01", value: "M" }],
        },
      ],
      variants: [
        {
          id: "variant_01",
          title: "M",
          sku: "SHIRT-M",
          options: [{ id: "optval_01" }],
        },
      ],
      categories: [{ id: "pcat_01" }, { id: "pcat_02" }],
      collection: { id: "pcol_01" },
    }
    const prepared = product.prepare(record)
    expect(prepared.links).toEqual([
      { entity: "category", medusaIds: ["pcat_01", "pcat_02"] },
      { entity: "collection", medusaIds: ["pcol_01"] },
    ])
    const result = upsertDocument(prepared, readAt, payloadIdOf)
    expect(result.ok && result.document).toEqual({
      handle: "shirt",
      title: "Shirt",
      subtitle: null,
      description: "Plain.",
      status: "published",
      options: [
        {
          medusaId: "opt_01",
          title: "Size",
          values: [{ medusaId: "optval_01", value: "M" }],
        },
      ],
      variants: [
        {
          medusaId: "variant_01",
          title: "M",
          sku: "SHIRT-M",
          optionValueIds: ["optval_01"],
        },
      ],
      categories: [7, 8],
      collection: 9,
      medusaUpdatedAt: "2026-11-12T10:00:00.000Z",
      archived: false,
      archivedAt: null,
    })
  })

  it("maps a category with its parent, and a bare collection", () => {
    const record = {
      id: "pcat_02",
      handle: "tees",
      name: "Tees",
      parent_category_id: "pcat_01",
      rank: 1,
      is_active: true,
      is_internal: false,
    }
    expect(
      syncEntity("category").prepare(record).toDocument(payloadIdOf),
    ).toEqual({
      handle: "tees",
      name: "Tees",
      description: null,
      parent: 7,
      rank: 1,
      isActive: true,
      isInternal: false,
    })
    expect(
      syncEntity("collection")
        .prepare({ id: "pcol_01", handle: "summer", title: "Summer" })
        .toDocument(payloadIdOf),
    ).toEqual({
      handle: "summer",
      title: "Summer",
    })
  })

  it("never writes a record whose links aren't in the CMS yet", () => {
    const record = syncEntity("product").prepare({
      id: "prod_01",
      handle: "shirt",
      title: "Shirt",
      status: "published",
      categories: [{ id: "pcat_01" }, { id: "pcat_09" }],
      collection: { id: "pcol_09" },
    })
    expect(upsertDocument(record, readAt, payloadIdOf)).toEqual({
      ok: false,
      missing: [
        { entity: "category", medusaIds: ["pcat_09"] },
        { entity: "collection", medusaIds: ["pcol_09"] },
      ],
    })
  })

  it("refuses a Query row that doesn't fit the entity", () => {
    expect(() =>
      syncEntity("collection").prepare({ id: "pcol_01", handle: 3 }),
    ).toThrow()
  })

  it("uses the model's entity names", () => {
    expect(SYNC_ENTITIES.map((entity) => entity.name).sort()).toEqual(
      [...ENTITY_NAMES].sort(),
    )
  })

  it("finds the products behind variant, option and option value events", () => {
    const children = syncEntity("product").childEvents
    const byEntity = Object.fromEntries(
      children.map((child) => [child.queryEntity, child]),
    )
    expect(
      byEntity.product_variant.ids({ id: "variant_01", product_id: "prod_01" }),
    ).toEqual(["prod_01"])
    expect(
      byEntity.product_option.ids({
        id: "opt_01",
        products: [{ id: "prod_01" }, { id: "prod_02" }],
      }),
    ).toEqual(["prod_01", "prod_02"])
    expect(
      byEntity.product_option_value.ids({
        id: "optval_01",
        option: { products: [{ id: "prod_03" }] },
      }),
    ).toEqual(["prod_03"])
    expect(
      byEntity.product_option_value.ids({ id: "optval_01", option: null }),
    ).toEqual([])
  })

  it("archives with the deletion time, or the read time", () => {
    expect(
      archiveDocument(readAt, new Date("2026-11-11T00:00:00.000Z")),
    ).toEqual({
      medusaUpdatedAt: "2026-11-12T10:00:00.000Z",
      archived: true,
      archivedAt: "2026-11-11T00:00:00.000Z",
    })
    expect(archiveDocument(readAt, null).archivedAt).toBe(
      "2026-11-12T10:00:00.000Z",
    )
  })
})

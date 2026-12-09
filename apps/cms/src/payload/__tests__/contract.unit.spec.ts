// The CMS against the content contract (docs/specs/content/page.v1.json):
// the spec is a valid schema and its examples pass, the CMS's rules use the contract's values,
// and Payload's generated schema (the source of payload-types.ts) has the contract's shape.
import { configToJSONSchema } from "payload"
import { beforeAll, describe, expect, it } from "vitest"

import config from "../../payload.config"
import {
  ANCHOR_MAX_LENGTH,
  ANCHOR_PATTERN,
  BACKGROUNDS,
  HREF_PATTERN,
  LINK_APPEARANCES,
  MAX_CATEGORIES,
  MAX_PRODUCTS,
  MEDIA_MIME_TYPES,
  RESERVED_SLUGS,
  SLUG_MAX_LENGTH,
  SLUG_PATTERN,
} from "../content-rules"
import { CONTRACT_BLOCK_TYPES, loadContract, pageValidator } from "./contract"

type Schema = {
  type?: string | string[]
  enum?: unknown[]
  const?: unknown
  pattern?: string
  maxLength?: number
  maxItems?: number
  minItems?: number
  required?: string[]
  properties?: Record<string, Schema>
  items?: Schema
  allOf?: Schema[]
  oneOf?: Schema[]
  not?: Schema
  $ref?: string
}

const contract = loadContract() as Schema & {
  $defs: Record<string, Schema>
  examples: unknown[]
}
const defs = contract.$defs

// Contract properties Payload declares nullable or optional but whose REST output is fixed
// by an afterRead hook (alwaysArray, optionalLinkField) or always set for an image upload.
// The integration test checks the real output against the schema.
const NORMALISED = new Set([
  "page.layout",
  "page.id",
  "hero.links",
  "heroSlider.slides.links",
  "mediaText.links",
  "ctaBand.links",
  "categoryGrid.categoryHandles",
  "productRail.viewAll",
  "signUp.links",
  "signUp.benefits",
  "signUp.signInLink",
  "faq.contactLink",
  "common.id",
  "media.id",
  "media.url",
  "media.width",
  "media.height",
  "media.mimeType",
  "media.sizes",
  // Array row ids, which Payload always sets.
  "featureGrid.items.id",
  "faq.items.id",
  "heroSlider.slides.id",
  "signUp.benefits.id",
  // Always a list after read (saved empty means the first 10).
  "quickOrder.variantIds",
])

// Payload fields the contract leaves out on purpose.
const PAYLOAD_ONLY = new Set(["page.createdAt"])

// `hero.id` is a common block field, listed once as `common.id`.
const isNormalised = (key: string): boolean => {
  const parts = key.split(".")
  return (
    NORMALISED.has(key) ||
    (parts.length === 2 &&
      parts[1] in (defs.common.properties ?? {}) &&
      NORMALISED.has(`common.${parts[1]}`))
  )
}

// A nested property, failing the test with its path when the schema doesn't have it.
const prop = (schema: Schema | undefined, ...path: string[]): Schema => {
  let current = schema
  for (const key of path) current = current?.properties?.[key]
  if (!current) throw new Error(`Schema has no ${path.join(".")}`)
  return current
}

const types = (schema: Schema | undefined): string[] =>
  schema?.type === undefined
    ? []
    : Array.isArray(schema.type)
      ? schema.type
      : [schema.type]

const withCommon = (schema: Schema): Schema => ({
  ...schema,
  required: [...(defs.common.required ?? []), ...(schema.required ?? [])],
  properties: { ...defs.common.properties, ...schema.properties },
})

let payloadDefs: Record<string, Schema>

beforeAll(async () => {
  const jsonSchema = configToJSONSchema(await config)
  payloadDefs = jsonSchema.definitions as Record<string, Schema>
})

// Compares one contract object with Payload's: same property names, the contract's enums, and
// every required non-null contract property required and non-null in Payload.
const compareObjects = (
  name: string,
  wanted: Schema,
  actual: Schema,
  { bothWays }: { bothWays: boolean },
): string[] => {
  const problems: string[] = []
  const wantedProps = wanted.properties ?? {}
  const actualProps = actual.properties ?? {}

  for (const [prop, wantedProp] of Object.entries(wantedProps)) {
    const key = `${name}.${prop}`
    const actualProp = actualProps[prop]
    if (!actualProp) {
      if (!isNormalised(key)) problems.push(`${key} is missing in Payload`)
      continue
    }
    if (wantedProp.enum && !isNormalised(key)) {
      const actualEnum = actualProp.enum ?? []
      if (
        JSON.stringify([...actualEnum].sort()) !==
        JSON.stringify([...wantedProp.enum].sort())
      ) {
        problems.push(`${key} options ${actualEnum} != ${wantedProp.enum}`)
      }
    }
    const required = wanted.required?.includes(prop) ?? false
    const nullable =
      types(wantedProp).includes("null") || Boolean(wantedProp.oneOf)
    if (required && !nullable && !isNormalised(key)) {
      if (!actual.required?.includes(prop)) {
        problems.push(`${key} is required in the contract but not in Payload`)
      }
      if (types(actualProp).includes("null")) {
        problems.push(`${key} is nullable in Payload`)
      }
    }
    const wantedItems = wantedProp.items?.$ref
      ? defs[wantedProp.items.$ref.replace("#/$defs/", "")]
      : wantedProp.items
    if (wantedItems?.properties && actualProp.items?.properties) {
      problems.push(
        ...compareObjects(key, wantedItems, actualProp.items, { bothWays }),
      )
    }
  }

  if (bothWays) {
    for (const prop of Object.keys(actualProps)) {
      const key = `${name}.${prop}`
      if (!(prop in wantedProps) && !PAYLOAD_ONLY.has(key)) {
        problems.push(`${key} is in Payload but not in the contract`)
      }
    }
  }
  return problems
}

describe("content contract", () => {
  it("is a valid schema whose examples pass", () => {
    const validate = pageValidator()
    for (const example of contract.examples) {
      expect(validate(example), JSON.stringify(validate.errors)).toBe(true)
    }
  })

  it("lists the CMS's reserved slugs, slug and anchor rules", () => {
    const slug = prop(contract, "slug")
    expect(slug.not?.enum).toEqual([...RESERVED_SLUGS])
    expect(slug.pattern).toBe(SLUG_PATTERN.source)
    expect(slug.maxLength).toBe(SLUG_MAX_LENGTH)
    const anchor = prop(defs.common, "anchorId")
    expect(anchor.pattern).toBe(ANCHOR_PATTERN.source)
    expect(anchor.maxLength).toBe(ANCHOR_MAX_LENGTH)
  })

  it("uses the contract's link allowlist, enums and limits", () => {
    expect(new RegExp(prop(defs.link, "href").pattern ?? "").source).toBe(
      new RegExp(HREF_PATTERN.source.replaceAll("\\/", "/")).source,
    )
    expect(prop(defs.lexicalNode, "fields", "url").pattern).toBe(
      prop(defs.link, "href").pattern,
    )
    expect(prop(defs.common, "background").enum).toEqual([...BACKGROUNDS])
    expect(prop(defs.link, "appearance").enum).toEqual([...LINK_APPEARANCES])
    expect(prop(defs.media, "mimeType").enum).toEqual([...MEDIA_MIME_TYPES])
    expect(prop(defs.productRail, "limit")).toMatchObject({
      maximum: MAX_PRODUCTS,
    })
    expect(prop(defs.productRail, "productHandles").maxItems).toBe(MAX_PRODUCTS)
    expect(prop(defs.categoryGrid, "categoryHandles").maxItems).toBe(
      MAX_CATEGORIES,
    )
  })

  it("has exactly the contract's blocks", () => {
    const layout = prop(payloadDefs.pages, "layout")
    const payloadBlocks = (layout.items?.oneOf ?? []).map(
      (ref) =>
        prop(
          payloadDefs[(ref.$ref ?? "").replace("#/definitions/", "")],
          "blockType",
        ).const,
    )
    expect(payloadBlocks).toEqual(CONTRACT_BLOCK_TYPES)
  })

  it("matches the page shape", () => {
    expect(
      compareObjects("page", contract, payloadDefs.pages, { bothWays: true }),
    ).toEqual([])
    expect(
      compareObjects(
        "page.seo",
        prop(contract, "seo"),
        prop(payloadDefs.pages, "seo"),
        { bothWays: true },
      ),
    ).toEqual([])
  })

  it.each(CONTRACT_BLOCK_TYPES)("matches the %s block", (blockType) => {
    const payloadBlock = Object.values(payloadDefs).find(
      (def) => def.properties?.blockType?.const === blockType,
    )
    if (!payloadBlock) throw new Error(`Payload has no ${blockType} block`)
    expect(
      compareObjects(blockType, withCommon(defs[blockType]), payloadBlock, {
        bothWays: true,
      }),
    ).toEqual([])
  })

  it("has the media fields the storefront reads", async () => {
    expect(
      compareObjects("media", defs.media, payloadDefs.media, {
        bothWays: false,
      }),
    ).toEqual([])
    // mimeType is a plain string in Payload; the upload's allowlist enforces the contract's.
    const media = (await config).collections.find(
      (collection) => collection.slug === "media",
    )
    expect(media?.upload.mimeTypes).toEqual(prop(defs.media, "mimeType").enum)
    const sizes = Object.keys(prop(payloadDefs.media, "sizes").properties ?? {})
    expect(sizes).toEqual(
      Object.keys(prop(defs.media, "sizes").properties ?? {}),
    )
  })
})

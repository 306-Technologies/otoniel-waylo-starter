// The CMS against the catalog contract (docs/specs/content/catalog.v1.json): its examples pass,
// and Payload's generated schema for each synced collection has the contract's fields.
import { configToJSONSchema } from "payload"
import { beforeAll, describe, expect, it } from "vitest"

import config from "../../payload.config"
import {
  CATALOG_ENTITIES,
  catalogValidator,
  loadCatalogContract,
} from "./contract"

type Schema = {
  type?: string | string[]
  enum?: unknown[]
  required?: string[]
  properties?: Record<string, Schema>
  items?: Schema
  oneOf?: Schema[]
  examples?: unknown[]
}

const defs = (loadCatalogContract() as { $defs: Record<string, Schema> }).$defs
const ENTITIES = Object.keys(
  CATALOG_ENTITIES,
) as (keyof typeof CATALOG_ENTITIES)[]

let payloadDefs: Record<string, Schema>

beforeAll(async () => {
  payloadDefs = configToJSONSchema(await config).definitions as Record<
    string,
    Schema
  >
})

const types = (schema: Schema): string[] =>
  schema.type === undefined
    ? []
    : Array.isArray(schema.type)
      ? schema.type
      : [schema.type]

const nonNull = (schema: Schema): string[] =>
  types(schema)
    .filter((type) => type !== "null")
    .sort()

const isNullable = (schema: Schema): boolean =>
  types(schema).includes("null") ||
  (schema.oneOf ?? []).some((member) => types(member).includes("null"))

// Payload requires these, but the storefront doesn't read them, so the contract leaves them
// optional.
const OPTIONAL_IN_CONTRACT = new Set(["createdAt"])

// Both ways: property names, non-null types, enums and required. Array rows and groups are
// compared the same way, and a nested shape on only one side is a problem too.
const compare = (name: string, wanted: Schema, actual: Schema): string[] => {
  const problems: string[] = []
  const wantedProps = wanted.properties ?? {}
  const actualProps = actual.properties ?? {}
  for (const [prop, wantedProp] of Object.entries(wantedProps)) {
    const key = `${name}.${prop}`
    const actualProp = actualProps[prop]
    if (!actualProp) {
      // configToJSONSchema leaves out the top-level id; payload-types.ts adds it.
      if (name.includes(".") || prop !== "id") {
        problems.push(`${key} is missing in Payload`)
      }
      continue
    }
    if (
      wantedProp.type !== undefined &&
      actualProp.type !== undefined &&
      JSON.stringify(nonNull(wantedProp)) !==
        JSON.stringify(nonNull(actualProp))
    ) {
      problems.push(
        `${key} is ${nonNull(actualProp)} in Payload, not ${nonNull(wantedProp)}`,
      )
    }
    if (
      wantedProp.enum &&
      JSON.stringify([...(actualProp.enum ?? [])].sort()) !==
        JSON.stringify([...wantedProp.enum].sort())
    ) {
      problems.push(`${key} options differ`)
    }
    const wantedRequired = wanted.required?.includes(prop) ?? false
    const actualRequired = actual.required?.includes(prop) ?? false
    if (wantedRequired && !isNullable(wantedProp) && !actualRequired) {
      problems.push(`${key} is required in the contract but not in Payload`)
    }
    if (!wantedRequired && actualRequired && !OPTIONAL_IN_CONTRACT.has(prop)) {
      problems.push(`${key} is required in Payload but not in the contract`)
    }
    for (const [wantedShape, actualShape, where] of [
      [wantedProp.items, actualProp.items, `${key}[]`],
      [wantedProp, actualProp, key],
    ] as const) {
      const wantedNested = Boolean(wantedShape?.properties)
      const actualNested = Boolean(actualShape?.properties)
      if (wantedNested && actualNested && wantedShape && actualShape) {
        problems.push(...compare(where, wantedShape, actualShape))
      } else if (wantedNested !== actualNested && !wantedShape?.oneOf) {
        // A contract `oneOf` ($ref to media or lexical) is checked by the validator instead.
        problems.push(`${where} has fields on one side only`)
      }
    }
  }
  for (const prop of Object.keys(actualProps)) {
    if (!(prop in wantedProps)) {
      problems.push(`${name}.${prop} is in Payload but not in the contract`)
    }
  }
  return problems
}

describe("catalog contract", () => {
  it.each(ENTITIES)("has %s examples that pass", (entity) => {
    const validate = catalogValidator(entity)
    const examples = defs[entity].examples ?? []
    expect(examples.length).toBeGreaterThan(0)
    for (const example of examples) {
      expect(validate(example), JSON.stringify(validate.errors)).toBe(true)
    }
  })

  it.each(ENTITIES)("matches the %s collection", (entity) => {
    const actual = payloadDefs[CATALOG_ENTITIES[entity]]
    if (!actual) throw new Error(`Payload has no ${CATALOG_ENTITIES[entity]}`)
    expect(compare(entity, defs[entity], actual)).toEqual([])
  })
})

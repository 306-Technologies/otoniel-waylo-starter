import { readFileSync } from "fs"
import path from "path"
import { fileURLToPath } from "url"

import { Ajv2020, type ValidateFunction } from "ajv/dist/2020.js"
import addFormats from "ajv-formats"

const dirname = path.dirname(fileURLToPath(import.meta.url))
const CONTRACT_PATH = path.resolve(
  dirname,
  "../../../../../docs/specs/content/page.v1.json",
)

export const CONTRACT_BLOCK_TYPES = [
  "hero",
  "heroSlider",
  "quickOrder",
  "productRail",
  "categoryGrid",
  "richText",
  "mediaText",
  "ctaBand",
  "featureGrid",
  "faq",
  "signUp",
]

export const loadContract = (): Record<string, unknown> =>
  JSON.parse(readFileSync(CONTRACT_PATH, "utf8")) as Record<string, unknown>

export const pageValidator = (): ValidateFunction => {
  const ajv = new Ajv2020({ strict: true, allErrors: true })
  addFormats(ajv)
  return ajv.compile(loadContract())
}

const CATALOG_PATH = path.resolve(
  dirname,
  "../../../../../docs/specs/content/catalog.v1.json",
)
const CATALOG_ID = "urn:waylo-commerce:content:catalog:v1"

export const CATALOG_ENTITIES = {
  product: "catalog-products",
  category: "catalog-categories",
  collection: "catalog-collections",
} as const

export const loadCatalogContract = (): Record<string, unknown> =>
  JSON.parse(readFileSync(CATALOG_PATH, "utf8")) as Record<string, unknown>

// The catalog contract reuses the page contract's media and rich text definitions.
export const catalogValidator = (
  entity: keyof typeof CATALOG_ENTITIES,
): ValidateFunction => {
  const ajv = new Ajv2020({ strict: true, allErrors: true })
  addFormats(ajv)
  ajv.addSchema(loadContract())
  ajv.addSchema(loadCatalogContract())
  const validate = ajv.getSchema(`${CATALOG_ID}#/$defs/${entity}`)
  if (!validate) throw new Error(`The catalog contract has no ${entity}`)
  return validate
}

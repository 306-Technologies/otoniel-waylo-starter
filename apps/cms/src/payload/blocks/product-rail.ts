import { MAX_PRODUCTS } from "../content-rules"
import { optionalLinkField } from "../fields/link"
import {
  catalogPicker,
  handleFromPick,
  handlesFromPicks,
  hasPick,
  hasValue,
  legacyHandleAdmin,
} from "./catalog-refs"
import { defineBlock, validateHandle, validateHandles } from "./shared"

const sourceOf = (siblingData: unknown): unknown =>
  typeof siblingData === "object" &&
  siblingData !== null &&
  "source" in siblingData
    ? siblingData.source
    : undefined

const whenSource =
  (source: string) =>
  (_data: unknown, siblingData: unknown): boolean =>
    sourceOf(siblingData) === source

const isSource = (source: string) => (siblingData: unknown) =>
  sourceOf(siblingData) === source

const LEGACY =
  "Typed before records could be picked. Pick one above to replace it."

// The contract's handle fields stay (page.v1). Editors pick records; the handles are filled from
// them (catalog-refs.ts). A typed handle is still accepted, for pages saved before the pickers.
export const ProductRailBlock = defineBlock({
  slug: "productRail",
  dbName: "pages_blocks_product_rail",
  interfaceName: "ProductRailBlock",
  labels: { singular: "Product rail", plural: "Product rails" },
  fields: [
    { name: "heading", type: "text", required: true },
    {
      name: "badge",
      type: "text",
      maxLength: 24,
      admin: {
        description:
          "Optional. A short label on every card in this rail, such as Bestseller.",
      },
    },
    {
      name: "source",
      type: "select",
      required: true,
      defaultValue: "collection",
      options: [
        { value: "collection", label: "A collection" },
        { value: "category", label: "A category" },
        { value: "products", label: "Hand-picked products" },
      ],
    },
    catalogPicker(
      {
        name: "collection",
        type: "relationship",
        relationTo: "catalog-collections",
        admin: { condition: whenSource("collection") },
      },
      (value: unknown, siblingData: unknown) =>
        !isSource("collection")(siblingData) ||
        (value !== null && value !== undefined) ||
        hasValue(siblingData, "collectionHandle")
          ? true
          : "Pick a collection.",
    ),
    {
      name: "collectionHandle",
      type: "text",
      admin: legacyHandleAdmin(
        "collection",
        "collectionHandle",
        isSource("collection"),
        LEGACY,
      ),
      hooks: {
        beforeValidate: [
          handleFromPick({
            collection: "catalog-collections",
            pickField: "collection",
            active: isSource("collection"),
          }),
        ],
        afterRead: [
          handleFromPick({
            collection: "catalog-collections",
            pickField: "collection",
            active: isSource("collection"),
          }),
        ],
      },
      validate: (value: unknown, { siblingData }: { siblingData: unknown }) =>
        isSource("collection")(siblingData) &&
        !hasPick(siblingData, "collection")
          ? validateHandle(value)
          : true,
    },
    catalogPicker(
      {
        name: "category",
        type: "relationship",
        relationTo: "catalog-categories",
        admin: { condition: whenSource("category") },
      },
      (value: unknown, siblingData: unknown) =>
        !isSource("category")(siblingData) ||
        (value !== null && value !== undefined) ||
        hasValue(siblingData, "categoryHandle")
          ? true
          : "Pick a category.",
    ),
    {
      name: "categoryHandle",
      type: "text",
      admin: legacyHandleAdmin(
        "category",
        "categoryHandle",
        isSource("category"),
        LEGACY,
      ),
      hooks: {
        beforeValidate: [
          handleFromPick({
            collection: "catalog-categories",
            pickField: "category",
            active: isSource("category"),
          }),
        ],
        afterRead: [
          handleFromPick({
            collection: "catalog-categories",
            pickField: "category",
            active: isSource("category"),
          }),
        ],
      },
      validate: (value: unknown, { siblingData }: { siblingData: unknown }) =>
        isSource("category")(siblingData) && !hasPick(siblingData, "category")
          ? validateHandle(value)
          : true,
    },
    catalogPicker(
      {
        name: "products",
        type: "relationship",
        relationTo: "catalog-products",
        hasMany: true,
        maxRows: MAX_PRODUCTS,
        admin: {
          condition: whenSource("products"),
          description: "In display order.",
        },
      },
      (value: unknown, siblingData: unknown) => {
        if (!isSource("products")(siblingData)) return true
        const count = Array.isArray(value) ? value.length : 0
        if (count > MAX_PRODUCTS)
          return `Pick at most ${MAX_PRODUCTS} products.`
        return count > 0 || hasValue(siblingData, "productHandles")
          ? true
          : "Pick at least one product."
      },
    ),
    {
      name: "productHandles",
      type: "text",
      hasMany: true,
      maxRows: MAX_PRODUCTS,
      admin: legacyHandleAdmin(
        "products",
        "productHandles",
        isSource("products"),
        LEGACY,
      ),
      hooks: {
        beforeValidate: [
          handlesFromPicks({
            collection: "catalog-products",
            pickField: "products",
            active: isSource("products"),
          }),
        ],
        afterRead: [
          handlesFromPicks({
            collection: "catalog-products",
            pickField: "products",
            active: isSource("products"),
          }),
        ],
      },
      validate: (value: unknown, { siblingData }: { siblingData: unknown }) => {
        if (
          !isSource("products")(siblingData) ||
          hasPick(siblingData, "products")
        )
          return true
        if (!Array.isArray(value) || value.length === 0) {
          return "Pick at least one product."
        }
        if (value.length > MAX_PRODUCTS) {
          return `Add at most ${MAX_PRODUCTS} products.`
        }
        return validateHandles(value)
      },
    },
    {
      name: "limit",
      type: "number",
      required: true,
      defaultValue: 4,
      min: 1,
      max: MAX_PRODUCTS,
      admin: { description: "Most products to show, from any source." },
      validate: (value: unknown) =>
        typeof value === "number" &&
        Number.isInteger(value) &&
        value >= 1 &&
        value <= MAX_PRODUCTS
          ? true
          : `Enter a whole number from 1 to ${MAX_PRODUCTS}.`,
    },
    optionalLinkField("viewAll", "View all link"),
  ],
})

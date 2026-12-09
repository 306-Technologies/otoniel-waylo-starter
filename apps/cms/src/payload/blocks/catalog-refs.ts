import {
  validations,
  type FieldHook,
  type PayloadRequest,
  type RelationshipField,
  type RelationshipFieldValidation,
  type Where,
} from "payload"

import { MAX_CATEGORIES, MAX_PRODUCTS } from "../content-rules"

// The most ids one handle field looks up: the largest picker's maxRows.
const MAX_LOOKUP_IDS = Math.max(MAX_CATEGORIES, MAX_PRODUCTS)

// Block fields that pick synced catalog records (ADR 0019) instead of typed handles. The page
// contract still carries handles: the CMS fills them from the picked records' current handles
// when a page is saved and every time it is read, so a handle renamed in Waylo Commerce never
// goes stale. A page saved before the pickers keeps its typed handles until an editor picks.

type CatalogSlug =
  "catalog-products" | "catalog-categories" | "catalog-collections"

// Only records still in Waylo Commerce can be picked, and only published products: a pick's
// handle is public on a published page, and the catalog is otherwise private (access.ts).
const PICKABLE = {
  default: { archived: { equals: false } },
  products: { archived: { equals: false }, status: { equals: "published" } },
} satisfies Record<string, Where>

const UNAVAILABLE =
  "A picked record is no longer available in Waylo Commerce (deleted, or a product that isn't published). Remove it and save again."

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)

// A relationship value is the Payload id, or the document when populated.
const refId = (value: unknown): number | null => {
  if (typeof value === "number") return value
  return isRecord(value) && typeof value.id === "number" ? value.id : null
}

const refIds = (value: unknown): number[] =>
  Array.isArray(value)
    ? value.map(refId).filter((id): id is number => id !== null)
    : []

const siblingValue = (siblingData: unknown, name: string): unknown =>
  isRecord(siblingData) ? siblingData[name] : undefined

// Archived collections and categories keep their last handle: it no longer exists in Waylo
// Commerce, so the storefront skips it, as for any handle that no longer exists. A product that
// is archived or not published gives no handle, so a later move back to draft (or a rename
// before launch) never shows on a published page.
async function handlesOf(
  req: PayloadRequest,
  collection: CatalogSlug,
  ids: number[],
): Promise<Map<number, string>> {
  if (!ids.length) return new Map()
  // Saves are capped by each picker's maxRows, but live preview runs this on posted data.
  ids = ids.slice(0, MAX_LOOKUP_IDS)
  const { docs } = await req.payload.find({
    collection,
    where: {
      and: [
        { id: { in: ids } },
        ...(collection === "catalog-products" ? [PICKABLE.products] : []),
      ],
    },
    select: { handle: true },
    depth: 0,
    limit: ids.length,
    pagination: false,
    // Pages are read anonymously and with the preview key, neither of which reads the catalog.
    // Only the handles leave this hook, and the contract already carries them.
    overrideAccess: true,
    req,
  })
  return new Map(docs.map((doc) => [doc.id, doc.handle]))
}

type Fill = {
  collection: CatalogSlug
  pickField: string
  // Whether the block uses this picker (its `source`). Leftover picks of another source are
  // skipped, so a read doesn't look them up.
  active?: (siblingData: unknown) => boolean
}

// What a handle field holds with nothing picked. Typed handles of a page saved before the
// pickers are kept. Handles a removed pick filled are cleared on save, so a grid can go back to
// "every top-level category" and a rail asks for a new pick. A read (afterRead) has no previous
// doc and returns what was saved.
const withoutPick = (
  value: unknown,
  previousSiblingDoc: unknown,
  pickField: string,
  cleared: null | [],
): unknown => (hasPick(previousSiblingDoc, pickField) ? cleared : value)

/** Fills a handle field from its sibling picker, when one is picked. */
export const handleFromPick =
  ({ collection, pickField, active }: Fill): FieldHook =>
  async ({ value, siblingData, previousSiblingDoc, req }) => {
    if (active && !active(siblingData)) return value
    const id = refId(siblingValue(siblingData, pickField))
    if (id === null)
      return withoutPick(value, previousSiblingDoc, pickField, null)
    return (await handlesOf(req, collection, [id])).get(id) ?? null
  }

/**
 * Fills a list of handles from its sibling picker, in the picked order. Picks that give no handle
 * (a product no longer published) are left out. For the category grid an empty result would mean
 * every top-level category, but categories have no such filter and a pick always has a row (its
 * foreign key), so every picked category gives a handle.
 */
export const handlesFromPicks =
  ({ collection, pickField, active }: Fill): FieldHook =>
  async ({ value, siblingData, previousSiblingDoc, req }) => {
    if (active && !active(siblingData)) return value
    const ids = refIds(siblingValue(siblingData, pickField))
    if (!ids.length)
      return withoutPick(value, previousSiblingDoc, pickField, [])
    const handles = await handlesOf(req, collection, ids)
    return ids
      .map((id) => handles.get(id))
      .filter((handle): handle is string => typeof handle === "string")
  }

export const hasPick = (siblingData: unknown, pickField: string): boolean => {
  const value = siblingValue(siblingData, pickField)
  return Array.isArray(value) ? refIds(value).length > 0 : refId(value) !== null
}

export const hasValue = (siblingData: unknown, name: string): boolean => {
  const value = siblingValue(siblingData, name)
  return Array.isArray(value)
    ? value.length > 0
    : typeof value === "string" && value !== ""
}

// The picker itself (see PICKABLE). The value is always the Payload id (maxDepth 0), so a page
// read never populates catalog documents. `check` is the block's own rule; Payload's
// relationship validation runs after it, since a custom validate replaces Payload's and that is
// what enforces `filterOptions` on save. Its message is generic, so a pick that has since been
// archived (or a product moved back to draft) gets one that says what to do.
// Object.assign because a spread loses Payload's per-type field unions; callers pass a fresh
// object.
export const catalogPicker = <T extends RelationshipField>(
  field: T,
  check: (value: unknown, siblingData: unknown) => true | string = () => true,
): T => {
  const validate: RelationshipFieldValidation = async (value, options) => {
    const result = check(value, options.siblingData)
    if (result !== true) return result
    return (await validations.relationship(value, options)) === true
      ? true
      : UNAVAILABLE
  }
  return Object.assign(field, {
    maxDepth: 0,
    filterOptions:
      field.relationTo === "catalog-products"
        ? PICKABLE.products
        : PICKABLE.default,
    validate,
  })
}

// The handle field's admin settings: shown read-only, only for a page saved before the pickers
// that still has typed handles and no pick.
export const legacyHandleAdmin = (
  pickField: string,
  handleField: string,
  showFor: (siblingData: unknown) => boolean,
  description: string,
) => ({
  readOnly: true,
  description,
  condition: (_data: unknown, siblingData: unknown) =>
    showFor(siblingData) &&
    !hasPick(siblingData, pickField) &&
    hasValue(siblingData, handleField),
})

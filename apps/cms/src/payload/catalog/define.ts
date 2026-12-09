import {
  APIError,
  type CollectionBeforeChangeHook,
  type CollectionBeforeOperationHook,
  type CollectionConfig,
  type Field,
  type FieldAffectingData,
} from "payload"

import {
  canReadCatalog,
  isSyncRequest,
  nobody,
  staffField,
  syncField,
  syncOnly,
  syncOrStaff,
} from "../access"
import { blockRichTextField } from "../fields/rich-text"

type NamedField = Field & FieldAffectingData

// Medusa-owned: only the `sync` key writes it, and the admin panel shows it read-only.
// Object.assign because a spread loses Payload's per-type field unions. Every caller passes a
// fresh object (the builders below are functions), so nothing is shared between collections.
const medusaOwned = (field: NamedField): NamedField =>
  Object.assign(field, {
    access: { create: syncField, update: syncField },
    admin: { ...field.admin, readOnly: true },
  })

// Payload-owned: staff edit it after the first sync. The `sync` key never sends it, and a
// create never sets it, so a sync can't overwrite an editor's work.
const editorOwned = (field: NamedField): NamedField =>
  Object.assign(field, { access: { create: nobody, update: staffField } })

const syncFields = (): NamedField[] => [
  {
    name: "medusaId",
    label: "ID in Waylo Commerce",
    type: "text",
    required: true,
    unique: true,
    index: true,
    access: { create: syncField, update: nobody },
    admin: { readOnly: true, position: "sidebar" },
  },
  medusaOwned({
    name: "medusaUpdatedAt",
    label: "Last read from Waylo Commerce",
    type: "date",
    required: true,
    admin: { position: "sidebar" },
  }),
  {
    name: "syncedAt",
    label: "Last synced",
    type: "date",
    // Set by `recordSync`, which runs after field access.
    access: { create: nobody, update: nobody },
    admin: { readOnly: true, position: "sidebar" },
  },
  medusaOwned({
    name: "archived",
    type: "checkbox",
    required: true,
    defaultValue: false,
    admin: {
      position: "sidebar",
      description: "Deleted in Waylo Commerce. Kept here with its content.",
    },
  }),
  medusaOwned({
    name: "archivedAt",
    type: "date",
    admin: { position: "sidebar" },
  }),
]

// Clock skew allowed on `medusaUpdatedAt`. A far-future value would make every later sync of the
// document look stale, and those still answer 200, so the sender would never notice.
const MAX_FUTURE_MS = 5 * 60 * 1000

// Every sync create and update carries `medusaUpdatedAt`, archive writes included. Payload fills a
// missing field from the stored document before `recordSync` runs, so without this a write that
// leaves it out would pass the stale check.
const requireSyncTime: CollectionBeforeOperationHook = ({
  args,
  operation,
  req,
}) => {
  if (
    !isSyncRequest(req) ||
    (operation !== "create" && operation !== "update")
  ) {
    return args
  }
  const data: unknown = args.data
  const value =
    data && typeof data === "object" && "medusaUpdatedAt" in data
      ? data.medusaUpdatedAt
      : undefined
  const time = typeof value === "string" ? Date.parse(value) : Number.NaN
  if (Number.isNaN(time) || time > Date.now() + MAX_FUTURE_MS) {
    throw new APIError(
      "medusaUpdatedAt must be an ISO date no more than 5 minutes in the future.",
      400,
    )
  }
  return args
}

// Field access has already dropped what the caller may not write. A sync write older than the
// stored one keeps every Medusa-owned value and still succeeds, so the sender treats it as done
// and an out-of-order event can't roll the document back. Equal times are accepted, which lets
// the sender write each locale with the same `medusaUpdatedAt`.
const recordSync =
  (medusaFields: string[]): CollectionBeforeChangeHook =>
  ({ data, operation, originalDoc, req }) => {
    if (!isSyncRequest(req)) return data
    const stored = originalDoc?.medusaUpdatedAt
    const incoming = data.medusaUpdatedAt
    if (
      operation === "update" &&
      typeof stored === "string" &&
      typeof incoming === "string" &&
      Date.parse(incoming) < Date.parse(stored)
    ) {
      const kept = { ...data }
      for (const name of medusaFields) kept[name] = originalDoc?.[name]
      return kept
    }
    return { ...data, syncedAt: new Date().toISOString() }
  }

// Images go to `media`, which is public: anyone can list them, even for a product limited to a
// channel or company. Editors are told so on every catalog image field.
export const PUBLIC_IMAGE_NOTE =
  "Public as soon as it is uploaded, like every image in Media, even if this record is restricted."

// Content every synced entity can carry: long-form copy and SEO.
export const contentField = (): NamedField =>
  blockRichTextField({ name: "content", localized: true })

export const seoField = (): NamedField => ({
  name: "seo",
  label: "SEO",
  type: "group",
  fields: [
    { name: "title", type: "text", maxLength: 70, localized: true },
    { name: "description", type: "textarea", maxLength: 160, localized: true },
    {
      name: "image",
      type: "upload",
      relationTo: "media",
      admin: { description: PUBLIC_IMAGE_NOTE },
    },
  ],
})

/**
 * A collection synced from Medusa (ADR 0019, docs/specs/content/catalog.md). Never public,
 * written by the `sync` key, edited by staff in their own fields only, and never deleted:
 * a record deleted in Medusa is archived. A new synced entity is one call to this.
 */
export const defineCatalogCollection = ({
  slug,
  labels,
  description,
  useAsTitle,
  medusaFields,
  editorFields,
}: {
  slug: string
  labels: { singular: string; plural: string }
  description: string
  useAsTitle: string
  medusaFields: NamedField[]
  editorFields: NamedField[]
}): CollectionConfig => {
  // Restored by `recordSync` on a stale write. `medusaId` never changes after create.
  const sync = syncFields()
  const owned = [...sync.slice(1), ...medusaFields].map((field) => field.name)
  return {
    slug,
    labels,
    admin: {
      group: "Catalog",
      useAsTitle,
      defaultColumns: [useAsTitle, "handle", "archived", "syncedAt"],
      description,
    },
    access: {
      read: canReadCatalog,
      create: syncOnly,
      update: syncOrStaff,
      delete: nobody,
    },
    trash: false,
    // Duplicating would create a document Medusa doesn't own, with a made-up medusaId.
    disableDuplicate: true,
    hooks: {
      beforeOperation: [requireSyncTime],
      beforeChange: [recordSync(owned)],
    },
    fields: [
      ...sync,
      ...medusaFields.map(medusaOwned),
      ...editorFields.map(editorOwned),
    ],
  }
}

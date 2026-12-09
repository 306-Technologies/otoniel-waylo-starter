import {
  PUBLIC_IMAGE_NOTE,
  contentField,
  defineCatalogCollection,
  seoField,
} from "../catalog/define"

// Medusa product collections.
export const CatalogCollections = defineCatalogCollection({
  slug: "catalog-collections",
  labels: { singular: "Collection", plural: "Collections" },
  description:
    "Synced from Waylo Commerce. Add content here; change collection details in the Waylo Commerce admin.",
  useAsTitle: "title",
  medusaFields: [
    { name: "handle", type: "text", required: true, index: true },
    { name: "title", type: "text", required: true, localized: true },
  ],
  editorFields: [
    contentField(),
    {
      name: "image",
      type: "upload",
      relationTo: "media",
      admin: { description: PUBLIC_IMAGE_NOTE },
    },
    seoField(),
  ],
})

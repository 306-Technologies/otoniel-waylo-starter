import {
  PUBLIC_IMAGE_NOTE,
  contentField,
  defineCatalogCollection,
  seoField,
} from "../catalog/define"

// Medusa product categories. The storefront never shows content for a category Medusa doesn't
// return for the buyer, inactive and internal ones included.
export const CatalogCategories = defineCatalogCollection({
  slug: "catalog-categories",
  labels: { singular: "Category", plural: "Categories" },
  description:
    "Synced from Waylo Commerce. Add content here; change category details in the Waylo Commerce admin.",
  useAsTitle: "name",
  medusaFields: [
    { name: "handle", type: "text", required: true, index: true },
    { name: "name", type: "text", required: true, localized: true },
    { name: "description", type: "textarea", localized: true },
    { name: "parent", type: "relationship", relationTo: "catalog-categories" },
    { name: "rank", type: "number" },
    {
      name: "isActive",
      label: "Active",
      type: "checkbox",
      required: true,
      defaultValue: true,
    },
    {
      name: "isInternal",
      label: "Internal",
      type: "checkbox",
      required: true,
      defaultValue: false,
    },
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

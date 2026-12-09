import {
  PUBLIC_IMAGE_NOTE,
  contentField,
  defineCatalogCollection,
  seoField,
} from "../catalog/define"

const STATUSES = ["draft", "proposed", "published", "rejected"] as const

// Medusa products with their options and variants (docs/specs/content/catalog.md).
// No price, stock, image, sales channel or company data: the storefront takes those from Medusa.
export const CatalogProducts = defineCatalogCollection({
  slug: "catalog-products",
  labels: { singular: "Product", plural: "Products" },
  description:
    "Synced from Waylo Commerce. Add content here; change product details in the Waylo Commerce admin.",
  useAsTitle: "title",
  medusaFields: [
    { name: "handle", type: "text", required: true, index: true },
    { name: "title", type: "text", required: true, localized: true },
    { name: "subtitle", type: "text", localized: true },
    { name: "description", type: "textarea", localized: true },
    {
      name: "status",
      type: "select",
      required: true,
      options: [...STATUSES],
    },
    {
      name: "options",
      type: "array",
      fields: [
        {
          name: "medusaId",
          label: "ID in Waylo Commerce",
          type: "text",
          required: true,
        },
        { name: "title", type: "text", required: true, localized: true },
        {
          name: "values",
          type: "array",
          fields: [
            {
              name: "medusaId",
              label: "ID in Waylo Commerce",
              type: "text",
              required: true,
            },
            { name: "value", type: "text", required: true, localized: true },
          ],
        },
      ],
    },
    {
      name: "variants",
      type: "array",
      fields: [
        {
          name: "medusaId",
          label: "ID in Waylo Commerce",
          type: "text",
          required: true,
        },
        { name: "title", type: "text", required: true, localized: true },
        { name: "sku", label: "SKU", type: "text" },
        {
          name: "optionValueIds",
          label: "Option value IDs",
          type: "text",
          hasMany: true,
        },
      ],
    },
    {
      name: "categories",
      type: "relationship",
      relationTo: "catalog-categories",
      hasMany: true,
    },
    {
      name: "collection",
      type: "relationship",
      relationTo: "catalog-collections",
    },
  ],
  editorFields: [
    contentField(),
    {
      name: "highlights",
      type: "array",
      maxRows: 8,
      fields: [{ name: "text", type: "text", required: true, localized: true }],
    },
    {
      name: "gallery",
      type: "array",
      maxRows: 20,
      admin: { description: PUBLIC_IMAGE_NOTE },
      fields: [
        { name: "image", type: "upload", relationTo: "media", required: true },
      ],
    },
    seoField(),
  ],
})

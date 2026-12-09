import { MAX_CATEGORIES } from "../content-rules"
import { alwaysArray } from "../fields/link"
import {
  catalogPicker,
  handlesFromPicks,
  legacyHandleAdmin,
} from "./catalog-refs"
import { defineBlock, validateHandles } from "./shared"

export const CategoryGridBlock = defineBlock({
  slug: "categoryGrid",
  dbName: "pages_blocks_category_grid",
  interfaceName: "CategoryGridBlock",
  labels: { singular: "Category grid", plural: "Category grids" },
  fields: [
    { name: "heading", type: "text" },
    {
      name: "style",
      type: "select",
      required: true,
      defaultValue: "chips",
      options: [
        { value: "chips", label: "Chips" },
        { value: "cards", label: "Index list (thumbnail, name, item count)" },
      ],
    },
    catalogPicker(
      {
        name: "categories",
        type: "relationship",
        relationTo: "catalog-categories",
        hasMany: true,
        maxRows: MAX_CATEGORIES,
        admin: {
          description:
            "In display order. Leave empty to show every top-level category.",
        },
      },
      (value: unknown) =>
        Array.isArray(value) && value.length > MAX_CATEGORIES
          ? `Pick at most ${MAX_CATEGORIES} categories.`
          : true,
    ),
    {
      // Filled from `categories` (catalog-refs.ts); typed handles are still accepted, for pages
      // saved before the picker.
      name: "categoryHandles",
      type: "text",
      hasMany: true,
      maxRows: MAX_CATEGORIES,
      admin: legacyHandleAdmin(
        "categories",
        "categoryHandles",
        () => true,
        "Typed before categories could be picked. Pick them above to replace these.",
      ),
      // A custom validate replaces Payload's, so check maxRows here too.
      validate: (value: unknown) =>
        Array.isArray(value) && value.length > MAX_CATEGORIES
          ? `Add at most ${MAX_CATEGORIES} categories.`
          : validateHandles(value),
      hooks: {
        beforeValidate: [
          handlesFromPicks({
            collection: "catalog-categories",
            pickField: "categories",
          }),
        ],
        // Saved empty means every top-level category, so always return a list.
        afterRead: [
          handlesFromPicks({
            collection: "catalog-categories",
            pickField: "categories",
          }),
          alwaysArray,
        ],
      },
    },
  ],
})

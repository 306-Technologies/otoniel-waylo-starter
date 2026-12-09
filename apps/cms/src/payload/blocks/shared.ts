import type { Block, Field, TextFieldSingleValidation } from "payload"

import {
  ANCHOR_MAX_LENGTH,
  BACKGROUNDS,
  validateAnchorId,
} from "../content-rules"

const BACKGROUND_LABELS: Record<(typeof BACKGROUNDS)[number], string> = {
  default: "Default",
  muted: "Muted",
  dark: "Dark",
  brand: "Brand colour",
}

// Fields every block has. Theme tokens only, never colour pickers, so blocks follow the theme
// and dark mode. Uniqueness of anchorId within a page is checked on the layout field.
const commonFields: Field[] = [
  {
    type: "row",
    fields: [
      {
        name: "anchorId",
        label: "Anchor ID",
        type: "text",
        maxLength: ANCHOR_MAX_LENGTH,
        validate: ((value) =>
          validateAnchorId(value)) as TextFieldSingleValidation,
        admin: {
          description:
            "Optional. Lets links such as #faq jump to this section. Unique on the page.",
        },
      },
      {
        name: "background",
        type: "select",
        required: true,
        defaultValue: "default",
        options: BACKGROUNDS.map((value) => ({
          value,
          label: BACKGROUND_LABELS[value],
        })),
      },
    ],
  },
]

/**
 * Builds a page block with the shared fields. `slug` is the contract's `blockType` and `dbName`
 * names its tables: both are permanent once shipped, because a rename is a data migration.
 */
export const defineBlock = (
  block: Omit<Block, "dbName"> & { dbName: string },
): Block => ({
  ...block,
  fields: [...block.fields, ...commonFields],
})

// Medusa handles, never product names or prices: the storefront resolves them per request.
export const validateHandle = (value: unknown): true | string => {
  if (typeof value !== "string" || value.trim() === "") return "Enter a handle."
  return /\s/.test(value) ? "Handles have no spaces." : true
}

export const validateHandles = (value: unknown): true | string => {
  if (value === null || value === undefined) return true
  if (!Array.isArray(value)) return "Enter handles."
  for (const handle of value) {
    const result = validateHandle(handle)
    if (result !== true) return result
  }
  return true
}

// Duplicate anchor IDs in one layout, for the layout field's validate.
export const findDuplicateAnchor = (layout: unknown): string | null => {
  if (!Array.isArray(layout)) return null
  const seen = new Set<string>()
  for (const block of layout as { anchorId?: unknown }[]) {
    const anchor = block?.anchorId
    if (typeof anchor !== "string" || anchor === "") continue
    if (seen.has(anchor)) return anchor
    seen.add(anchor)
  }
  return null
}

import type { Field, GlobalConfig } from "payload"

import {
  DEFAULT_BRAND_COLOUR,
  THEME_MODES,
  THEME_PRESETS,
  parseBrandColour,
} from "@waylo-commerce/ui/lib/themes"

import { staffOnly } from "../access"

const PRESET_LABELS: Record<(typeof THEME_PRESETS)[number], string> = {
  default: "Default (orange)",
  ocean: "Ocean (blue)",
  forest: "Forest (green)",
}

const MODE_LABELS: Record<(typeof THEME_MODES)[number], string> = {
  light: "Light",
  dark: "Dark",
  system: "Follow the visitor's device",
}

// Logos and icons need transparency, so JPEG is left out. AVIF isn't a safe tab icon everywhere.
const TRANSPARENT_IMAGES = { mimeType: { in: ["image/png", "image/webp"] } }

/**
 * A light and a dark version of one image from the public media library. The storefront
 * checks both like any page image and uses one for both modes when the other is empty.
 */
const imagePair = ({
  name,
  label,
  description,
}: {
  name: string
  label: string
  description: string
}): Field => ({
  name,
  label,
  type: "group",
  admin: { description },
  fields: [
    {
      type: "row",
      fields: [
        {
          name: "light",
          label: "For light backgrounds",
          type: "upload",
          relationTo: "media",
          filterOptions: TRANSPARENT_IMAGES,
        },
        {
          name: "dark",
          label: "For dark backgrounds",
          type: "upload",
          relationTo: "media",
          filterOptions: TRANSPARENT_IMAGES,
        },
      ],
    },
  ],
})

/**
 * Storefront look: preset, optional brand colour, light or dark mode, and optional logo and
 * logo icon, each with a light and a dark version.
 * The storefront reads it from the public REST route `/api/globals/theme`
 * and validates every value again (`parseTheme` in @waylo-commerce/ui).
 */
export const Theme: GlobalConfig = {
  slug: "theme",
  label: "Storefront theme",
  admin: {
    description:
      "Changes show on the storefront within about 10 seconds. Reload the page to see them.",
  },
  access: {
    // Public so the storefront can read it without a CMS session. Nothing here is private.
    read: () => true,
    // CMS staff only, never an API-key role.
    update: staffOnly,
  },
  fields: [
    {
      name: "preset",
      type: "select",
      required: true,
      defaultValue: "default",
      options: THEME_PRESETS.map((value) => ({
        value,
        label: PRESET_LABELS[value],
      })),
      admin: {
        description: "Starting palette for buttons, links and focus rings.",
      },
    },
    {
      name: "brandColour",
      label: "Brand colour",
      type: "text",
      admin: {
        placeholder: DEFAULT_BRAND_COLOUR,
        description:
          "Optional hex colour, for example #2563eb. Replaces the preset's brand colour. Text on it switches between black and white automatically.",
      },
      validate: (value: string | null | undefined) => {
        if (!value || value.trim() === "") return true
        return parseBrandColour(value)
          ? true
          : "Enter a hex colour such as #2563eb or #26e."
      },
      hooks: {
        // Store the normalised form so the storefront and admin agree.
        beforeChange: [
          ({ value }) =>
            typeof value === "string" && value.trim() !== ""
              ? parseBrandColour(value)
              : null,
        ],
      },
    },
    {
      name: "mode",
      type: "select",
      required: true,
      defaultValue: "light",
      options: THEME_MODES.map((value) => ({
        value,
        label: MODE_LABELS[value],
      })),
    },
    imagePair({
      name: "logo",
      label: "Logo",
      description:
        "Optional. The full logo, shown in the storefront header, checkout and footer in place of the store name. PNG or WebP with a transparent background, at least 320 px wide. SVG isn't accepted.",
    }),
    imagePair({
      name: "icon",
      label: "Logo icon",
      description:
        "Optional. A square mark, at least 512 × 512 px. Used as the browser tab icon, and next to the store name when there's no full logo. PNG or WebP. SVG isn't accepted.",
    }),
  ],
}

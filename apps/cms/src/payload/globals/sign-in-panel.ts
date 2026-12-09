import type { GlobalConfig } from "payload"

import { canReadStorefrontContent, staffOnly } from "../access"

/**
 * The image panel beside the storefront's sign-in and register forms (`/<country>/account`):
 * a photo, a customer quote and up to three short benefits. Contract: docs/specs/content,
 * "Sign-in panel". The storefront reads it with the `storefront` API key and checks every
 * value again; without the key, or when the CMS doesn't answer, it shows its built-in panel.
 */
export const SignInPanel: GlobalConfig = {
  slug: "sign-in-panel",
  label: "Sign-in panel",
  admin: {
    description:
      "The photo, quote and benefits beside the sign-in and register forms. Shown on wide screens only. Changes show within about a minute.",
  },
  access: {
    read: canReadStorefrontContent,
    // CMS staff only, never an API-key role.
    update: staffOnly,
  },
  fields: [
    {
      name: "image",
      type: "upload",
      relationTo: "media",
      admin: {
        description:
          "Optional. A portrait or square photo, at least 1200 px tall. Text sits on its lower half, so keep that area calm. Empty uses the built-in photo.",
      },
    },
    {
      name: "quote",
      type: "textarea",
      maxLength: 200,
      admin: {
        description:
          "Optional. A short customer quote, without quotation marks. Empty hides the quote and its author.",
      },
    },
    {
      type: "row",
      fields: [
        {
          name: "quoteName",
          label: "Quote author",
          type: "text",
          maxLength: 60,
          admin: { width: "50%", description: "For example Dana Moreau." },
        },
        {
          name: "quoteRole",
          label: "Author's role and company",
          type: "text",
          maxLength: 80,
          admin: {
            width: "50%",
            description:
              "Optional. For example Operations lead, Northwind Builders.",
          },
        },
      ],
    },
    {
      name: "benefits",
      type: "array",
      maxRows: 3,
      labels: { singular: "Benefit", plural: "Benefits" },
      admin: {
        description:
          "Optional. Up to three short points shown under the quote, each a few words.",
      },
      fields: [
        {
          name: "text",
          type: "text",
          required: true,
          maxLength: 40,
        },
      ],
    },
  ],
}

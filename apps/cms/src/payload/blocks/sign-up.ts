import { alwaysArray, linksField, optionalLinkField } from "../fields/link"
import { defineBlock } from "./shared"

// The trade account section (Figma "Block 07 · Trade account"). No form fields yet: nothing
// receives trade applications, so the apply link goes to sign-up.
export const SignUpBlock = defineBlock({
  slug: "signUp",
  dbName: "pages_blocks_sign_up",
  interfaceName: "SignUpBlock",
  labels: { singular: "Sign up section", plural: "Sign up sections" },
  fields: [
    { name: "image", type: "upload", relationTo: "media", required: true },
    {
      name: "quote",
      type: "textarea",
      admin: {
        description: "Optional. A customer quote shown over the photo.",
      },
    },
    {
      name: "attribution",
      type: "text",
      admin: {
        description: "Optional. Who said it, such as Dana K. · Ops lead.",
      },
    },
    { name: "heading", type: "text", required: true },
    {
      name: "benefits",
      type: "array",
      maxRows: 6,
      labels: { singular: "Benefit", plural: "Benefits" },
      fields: [{ name: "text", type: "text", required: true }],
      hooks: { afterRead: [alwaysArray] },
    },
    {
      ...linksField({ maxRows: 1 }),
      label: "Apply button",
      admin: {
        description: "Usually Apply in 2 minutes, linking to /account.",
      },
    },
    {
      name: "signInPrompt",
      type: "text",
      admin: {
        description:
          "Optional. Text before the sign-in link, such as Already trading with us?",
      },
    },
    optionalLinkField("signInLink", "Sign-in link"),
  ],
})

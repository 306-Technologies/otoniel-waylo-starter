import { optionalLinkField } from "../fields/link"
import { blockRichTextField } from "../fields/rich-text"
import { defineBlock } from "./shared"

export const FaqBlock = defineBlock({
  slug: "faq",
  dbName: "pages_blocks_faq",
  interfaceName: "FaqBlock",
  labels: { singular: "FAQ", plural: "FAQs" },
  fields: [
    { name: "heading", type: "text" },
    {
      name: "intro",
      type: "textarea",
      admin: { description: "Optional. Short text under the heading." },
    },
    optionalLinkField("contactLink", "Contact button"),
    {
      name: "items",
      type: "array",
      required: true,
      minRows: 1,
      labels: { singular: "Question", plural: "Questions" },
      fields: [
        { name: "question", type: "text", required: true },
        blockRichTextField({ name: "answer", required: true }),
      ],
    },
  ],
})

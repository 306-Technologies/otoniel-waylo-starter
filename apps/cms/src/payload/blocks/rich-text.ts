import { blockRichTextField } from "../fields/rich-text"
import { defineBlock } from "./shared"

export const RichTextBlock = defineBlock({
  slug: "richText",
  dbName: "pages_blocks_rich_text",
  interfaceName: "RichTextBlock",
  labels: { singular: "Rich text", plural: "Rich text" },
  fields: [
    blockRichTextField({ name: "content", required: true }),
    {
      name: "width",
      type: "select",
      required: true,
      defaultValue: "narrow",
      options: [
        { value: "narrow", label: "Narrow (reading width)" },
        { value: "wide", label: "Wide" },
      ],
    },
  ],
})

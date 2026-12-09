import { linksField } from "../fields/link"
import { blockRichTextField } from "../fields/rich-text"
import { defineBlock } from "./shared"

export const MediaTextBlock = defineBlock({
  slug: "mediaText",
  dbName: "pages_blocks_media_text",
  interfaceName: "MediaTextBlock",
  labels: { singular: "Media and text", plural: "Media and text" },
  fields: [
    { name: "heading", type: "text", required: true },
    blockRichTextField({ name: "body" }),
    { name: "image", type: "upload", relationTo: "media", required: true },
    {
      name: "imagePosition",
      type: "select",
      required: true,
      defaultValue: "left",
      options: [
        { value: "left", label: "Left" },
        { value: "right", label: "Right" },
      ],
    },
    linksField({ maxRows: 2 }),
  ],
})

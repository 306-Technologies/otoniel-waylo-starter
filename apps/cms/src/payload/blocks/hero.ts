import { linksField } from "../fields/link"
import { defineBlock } from "./shared"

export const HeroBlock = defineBlock({
  slug: "hero",
  dbName: "pages_blocks_hero",
  interfaceName: "HeroBlock",
  labels: { singular: "Hero banner", plural: "Hero banners" },
  fields: [
    { name: "eyebrow", type: "text" },
    { name: "heading", type: "text", required: true },
    { name: "body", type: "textarea" },
    linksField({ maxRows: 2 }),
    { name: "image", type: "upload", relationTo: "media" },
  ],
})

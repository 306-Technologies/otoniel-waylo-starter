import { linksField } from "../fields/link"
import { defineBlock } from "./shared"

export const CtaBandBlock = defineBlock({
  slug: "ctaBand",
  dbName: "pages_blocks_cta_band",
  interfaceName: "CtaBandBlock",
  labels: { singular: "Call to action band", plural: "Call to action bands" },
  fields: [
    { name: "heading", type: "text", required: true },
    { name: "body", type: "textarea" },
    linksField({ minRows: 1, maxRows: 2 }),
  ],
})

import { defineBlock } from "./shared"

export const FeatureGridBlock = defineBlock({
  slug: "featureGrid",
  dbName: "pages_blocks_feature_grid",
  interfaceName: "FeatureGridBlock",
  labels: { singular: "Feature grid", plural: "Feature grids" },
  fields: [
    { name: "heading", type: "text" },
    {
      name: "items",
      type: "array",
      required: true,
      minRows: 1,
      maxRows: 6,
      labels: { singular: "Feature", plural: "Features" },
      fields: [
        { name: "title", type: "text", required: true },
        { name: "body", type: "textarea" },
      ],
    },
  ],
})

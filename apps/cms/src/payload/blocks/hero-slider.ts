import { linksField } from "../fields/link"
import { defineBlock } from "./shared"

// The slider variant of the hero. The single banner stays the `hero` block.
export const HeroSliderBlock = defineBlock({
  slug: "heroSlider",
  dbName: "pages_blocks_hero_slider",
  interfaceName: "HeroSliderBlock",
  labels: { singular: "Hero slider", plural: "Hero sliders" },
  fields: [
    {
      name: "slides",
      type: "array",
      required: true,
      minRows: 1,
      maxRows: 6,
      labels: { singular: "Slide", plural: "Slides" },
      fields: [
        { name: "heading", type: "text", required: true },
        { name: "body", type: "textarea" },
        linksField({ maxRows: 2 }),
        {
          name: "image",
          label: "Desktop image",
          type: "upload",
          relationTo: "media",
          required: true,
          admin: {
            description:
              "Shown on tablets and desktops, cropped to a wide frame. Set the image's focal point to keep the subject in view.",
          },
        },
        {
          name: "mobileImage",
          label: "Mobile image",
          type: "upload",
          relationTo: "media",
          admin: {
            description:
              "Optional. Shown on phones, cropped to a 4:5 portrait frame. Without it, phones get the desktop image.",
          },
        },
      ],
    },
  ],
})

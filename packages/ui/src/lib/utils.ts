import { type ClassValue, clsx } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

// The storefront's own font size and shadow tokens (see the app's Tailwind config). Without
// them tailwind-merge reads `text-ui` as a colour and drops it next to `text-foreground`.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [{ text: ["ui", "2xs"] }],
      shadow: [
        {
          shadow: [
            "outline",
            "outline-active",
            "outline-error",
            "outline-focus",
            "focus",
            "ring",
            "ring-focus",
            "card",
            "flyout",
            "modal",
          ],
        },
      ],
    },
  },
})

/** Joins class names and lets later Tailwind classes win over earlier ones. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

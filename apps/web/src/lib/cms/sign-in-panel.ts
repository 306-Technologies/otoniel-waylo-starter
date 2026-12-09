import { isObject, mapImage, type MapOptions } from "@/lib/cms/map"
import type { CmsImage } from "@/lib/cms/types"

/** The panel beside the sign-in and register forms (docs/specs/content, "Sign-in panel"). */
export type SignInPanel = {
  /** Null draws the built-in photo. */
  image: CmsImage | null
  quote: { text: string; name: string | null; role: string | null } | null
  benefits: string[]
}

/** Shown until the CMS global is first saved, or when the CMS can't be read. */
export const DEFAULT_SIGN_IN_PANEL: SignInPanel = {
  image: null,
  quote: {
    text: "Reorders for 40 sites used to take a week of emails. Now the site leads build the order and I approve it from my phone.",
    name: "Dana Moreau",
    role: "Operations lead, Northwind Builders",
  },
  benefits: [
    "Your contract prices",
    "Net 30 invoicing",
    "Team budgets & approvals",
  ],
}

const MAX_BENEFITS = 3

/** Trimmed, cut to `max` characters, or null when empty. */
const text = (value: unknown, max: number): string | null => {
  if (typeof value !== "string") return null
  const trimmed = value.trim()
  return trimmed ? trimmed.slice(0, max) : null
}

/**
 * Turns the CMS `sign-in-panel` global (read at `depth=1`) into props. A global that was never
 * saved has no `updatedAt` and gives the built-in panel.
 */
export function parseSignInPanel(
  value: unknown,
  options: MapOptions
): SignInPanel {
  if (!isObject(value) || typeof value.updatedAt !== "string") {
    return DEFAULT_SIGN_IN_PANEL
  }

  const quote = text(value.quote, 200)
  const benefits = Array.isArray(value.benefits)
    ? value.benefits
        .map((row) => (isObject(row) ? text(row.text, 40) : null))
        .filter((benefit): benefit is string => benefit !== null)
        .slice(0, MAX_BENEFITS)
    : []

  return {
    image: mapImage(value.image, options),
    quote: quote
      ? {
          text: quote,
          name: text(value.quoteName, 60),
          role: text(value.quoteRole, 80),
        }
      : null,
    benefits,
  }
}

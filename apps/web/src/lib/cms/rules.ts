// Rules from the content contract (docs/specs/content/). The CMS checks the same values; the
// storefront checks them again because a CMS user can write any JSON over REST.

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
export const SLUG_MAX_LENGTH = 96

export const ANCHOR_PATTERN = /^[a-z][a-z0-9-]*$/
export const ANCHOR_MAX_LENGTH = 64

// `/path` (never `//` or `/\`), `#anchor`, `https://`, `mailto:` and `tel:`. Nothing else.
export const HREF_PATTERN =
  /^(?:\/(?![/\\])[^\s\\]*|#[a-z][a-z0-9-]*|https:\/\/[^\s]+|mailto:[^\s]+|tel:[+0-9(). -]+)$/

export const MEDIA_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
] as const

export const MAX_PRODUCTS = 12
export const MAX_CATEGORIES = 24
export const MAX_QUICK_ORDER_VARIANTS = 50
export const MAX_BADGE_LENGTH = 24
export const VARIANT_ID_PATTERN = /^variant_[A-Za-z0-9]{1,64}$/

export const isValidSlug = (value: string): boolean =>
  value.length <= SLUG_MAX_LENGTH && SLUG_PATTERN.test(value)

export const isValidHref = (value: unknown): value is string =>
  typeof value === "string" && HREF_PATTERN.test(value)

export const isValidAnchor = (value: unknown): value is string =>
  typeof value === "string" &&
  value.length <= ANCHOR_MAX_LENGTH &&
  ANCHOR_PATTERN.test(value)

/** Clamps a count from the CMS to 1..max. */
export const clampCount = (value: unknown, max: number): number => {
  const number = typeof value === "number" ? Math.floor(value) : NaN
  return Number.isFinite(number) ? Math.min(Math.max(number, 1), max) : max
}

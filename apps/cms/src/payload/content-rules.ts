// Rules from the content contract (docs/specs/content/page.v1.json).
// The contract test checks every value here against the schema, so change the contract first.

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
export const SLUG_MAX_LENGTH = 96

// Slugs the storefront routes or reserves. A new top-level storefront route adds its slug here.
export const RESERVED_SLUGS = [
  "account",
  "api",
  "cart",
  "categories",
  "checkout",
  "collections",
  "order",
  "preview",
  "products",
  "store",
] as const

export const ANCHOR_PATTERN = /^[a-z][a-z0-9-]*$/
export const ANCHOR_MAX_LENGTH = 64

// `/path` (never `//` or `/\`), `#anchor`, `https://`, `mailto:` and `tel:`. Nothing else, `http://` included.
export const HREF_PATTERN =
  /^(?:\/(?![/\\])[^\s\\]*|#[a-z][a-z0-9-]*|https:\/\/[^\s]+|mailto:[^\s]+|tel:[+0-9(). -]+)$/

export const BACKGROUNDS = ["default", "muted", "dark", "brand"] as const
export const LINK_APPEARANCES = ["primary", "outline", "link"] as const

export const MEDIA_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
] as const

export const MAX_PRODUCTS = 12
export const MAX_CATEGORIES = 24
export const MAX_QUICK_ORDER_VARIANTS = 50
export const VARIANT_ID_PATTERN = /^variant_[A-Za-z0-9]{1,64}$/

export const validateSlug = (value: unknown): true | string => {
  if (typeof value !== "string" || value === "") return "Enter a slug."
  if (value.length > SLUG_MAX_LENGTH) {
    return `Use at most ${SLUG_MAX_LENGTH} characters.`
  }
  if (!SLUG_PATTERN.test(value)) {
    return "Use lowercase letters and numbers joined by single hyphens, for example spring-sale."
  }
  if ((RESERVED_SLUGS as readonly string[]).includes(value)) {
    return `"${value}" is used by the storefront. Choose another slug.`
  }
  return true
}

export const validateHref = (value: unknown): true | string => {
  if (typeof value !== "string" || value === "") return "Enter a link."
  return HREF_PATTERN.test(value)
    ? true
    : "Use a storefront path such as /store, an anchor such as #faq, or an https://, mailto: or tel: link."
}

export const validateAnchorId = (value: unknown): true | string => {
  if (value === null || value === undefined || value === "") return true
  if (typeof value !== "string") return "Enter text."
  if (value.length > ANCHOR_MAX_LENGTH) {
    return `Use at most ${ANCHOR_MAX_LENGTH} characters.`
  }
  return ANCHOR_PATTERN.test(value)
    ? true
    : "Start with a lowercase letter, then use lowercase letters, numbers and hyphens."
}

// Plain props for CMS pages. Block components only ever see these, never Payload shapes.

export type Background = "default" | "muted" | "dark" | "brand"

export type CmsLink = {
  label: string
  /** Checked against the contract's allowlist. `/path` has no country code yet. */
  href: string
  newTab: boolean
  appearance: "primary" | "outline" | "link"
}

export type CmsImageSource = { url: string; width: number }

export type CmsImage = {
  url: string
  alt: string
  width: number
  height: number
  /** The generated sizes plus the original, narrowest first. */
  sources: CmsImageSource[]
  /** The editor's focal point in percent from the left and top. null is the centre. */
  focal: { x: number; y: number } | null
}

export type RichAlign = "left" | "center" | "right" | "justify"

export type RichText = {
  text: string
  bold: boolean
  italic: boolean
  strikethrough: boolean
  underline: boolean
  code: boolean
}

export type RichNode =
  | ({ kind: "text" } & RichText)
  | { kind: "linebreak" }
  | { kind: "paragraph"; align?: RichAlign; children: RichNode[] }
  | { kind: "quote"; align?: RichAlign; children: RichNode[] }
  | {
      kind: "heading"
      level: 2 | 3 | 4
      align?: RichAlign
      children: RichNode[]
    }
  | { kind: "list"; ordered: boolean; children: RichNode[] }
  | { kind: "listitem"; children: RichNode[] }
  | { kind: "link"; href: string; newTab: boolean; children: RichNode[] }
  | { kind: "fragment"; children: RichNode[] }

type Common = {
  id: string
  anchorId: string | null
  background: Background
}

export type HeroBlock = Common & {
  type: "hero"
  eyebrow: string | null
  heading: string
  body: string | null
  links: CmsLink[]
  image: CmsImage | null
}

export type HeroSlide = {
  id: string
  heading: string
  body: string | null
  links: CmsLink[]
  image: CmsImage
  /** Replaces `image` on phones. */
  mobileImage: CmsImage | null
}

export type HeroSliderBlock = Common & {
  type: "heroSlider"
  /** One to six, each with an image. */
  slides: HeroSlide[]
}

export type ProductRailBlock = Common & {
  type: "productRail"
  heading: string
  /** A short label on every card in the rail, such as "Bestseller". */
  badge: string | null
  source:
    | { kind: "collection"; handle: string }
    | { kind: "category"; handle: string }
    | { kind: "products"; handles: string[] }
  limit: number
  viewAll: CmsLink | null
}

export type CategoryGridBlock = Common & {
  type: "categoryGrid"
  heading: string | null
  style: "chips" | "cards"
  /** Empty means every top-level category. */
  handles: string[]
}

export type RichTextBlock = Common & {
  type: "richText"
  content: RichNode[]
  width: "narrow" | "wide"
}

export type MediaTextBlock = Common & {
  type: "mediaText"
  heading: string
  body: RichNode[]
  image: CmsImage
  imagePosition: "left" | "right"
  links: CmsLink[]
}

export type CtaBandBlock = Common & {
  type: "ctaBand"
  heading: string
  body: string | null
  links: CmsLink[]
}

export type FeatureGridBlock = Common & {
  type: "featureGrid"
  heading: string | null
  items: { id: string; title: string; body: string | null }[]
}

export type FaqBlock = Common & {
  type: "faq"
  heading: string | null
  intro: string | null
  /** A button under the intro, such as "Talk to the trade desk". */
  contactLink: CmsLink | null
  items: { id: string; question: string; answer: RichNode[] }[]
}

/** A block type this storefront doesn't know. Renders a placeholder in development only. */
export type SignUpBlock = Common & {
  type: "signUp"
  heading: string
  /** Null when the image was deleted: the photo panel uses the dark theme colour. */
  image: CmsImage | null
  quote: string | null
  attribution: string | null
  benefits: { id: string; text: string }[]
  /** The apply button, when set. */
  link: CmsLink | null
  signInPrompt: string | null
  signInLink: CmsLink | null
}

export type UnknownBlock = Common & { type: "unknown"; blockType: string }

export type QuickOrderBlock = Common & {
  type: "quickOrder"
  heading: string | null
  productHandle: string
  /** Medusa variant ids shown first, in order. Empty shows the product's first 10. */
  variantIds: string[]
}

export type CmsBlock =
  | HeroBlock
  | HeroSliderBlock
  | QuickOrderBlock
  | ProductRailBlock
  | CategoryGridBlock
  | RichTextBlock
  | MediaTextBlock
  | CtaBandBlock
  | FeatureGridBlock
  | FaqBlock
  | SignUpBlock
  | UnknownBlock

export type CmsPage = {
  id: number
  title: string
  slug: string
  blocks: CmsBlock[]
  seo: {
    title: string | null
    description: string | null
    image: CmsImage | null
    noIndex: boolean
  }
}

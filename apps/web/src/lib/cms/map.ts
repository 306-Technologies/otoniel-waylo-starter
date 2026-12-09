import {
  MAX_CATEGORIES,
  MAX_PRODUCTS,
  MAX_BADGE_LENGTH,
  MAX_QUICK_ORDER_VARIANTS,
  VARIANT_ID_PATTERN,
  MEDIA_MIME_TYPES,
  clampCount,
  isValidAnchor,
  isValidHref,
} from "./rules"
import type {
  Background,
  CmsBlock,
  CmsImage,
  CmsImageSource,
  CmsLink,
  CmsPage,
  HeroSlide,
  RichAlign,
  RichNode,
} from "./types"

// The mapping layer (ADR 0017): CMS JSON in, plain props out. It never throws on CMS data.
// An unknown presentational value falls back to the first listed value, a missing optional
// image is dropped, and anything else that doesn't fit drops the block, not the page.

export type MapOptions = {
  /** `CMS_MEDIA_URL`. Images from any other origin are dropped. Unset drops every image. */
  mediaOrigin: string | undefined
  /** In production only `https://` media is accepted. */
  production: boolean
}

type Json = Record<string, unknown>

export const isObject = (value: unknown): value is Json =>
  typeof value === "object" && value !== null && !Array.isArray(value)

const text = (value: unknown): string | null =>
  typeof value === "string" && value.trim() !== "" ? value : null

// Ids become React keys and lookup keys, so only plain ones are kept (never `__proto__`).
const ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/

const id = (value: unknown, fallback: string): string =>
  typeof value === "string" && ID_PATTERN.test(value) ? value : fallback

/** Gives repeated ids a suffix, so React keys and commerce lookups stay one per item. */
const uniqueIds = <T extends { id: string }>(items: T[]): T[] => {
  const seen = new Set<string>()
  return items.map((item) => {
    let id = item.id
    for (let n = 2; seen.has(id); n++) id = `${item.id}-${n}`
    seen.add(id)
    return id === item.id ? item : { ...item, id }
  })
}

const array = (value: unknown): unknown[] => (Array.isArray(value) ? value : [])

const isOneOf = <T extends string>(
  value: unknown,
  values: readonly T[]
): value is T => values.some((item) => item === value)

const oneOf = <T extends string>(value: unknown, values: readonly T[]): T =>
  isOneOf(value, values) ? value : values[0]

const handles = (value: unknown, max: number): string[] =>
  array(value)
    .map(text)
    .filter((handle): handle is string => handle !== null)
    .slice(0, max)

// Media

const mediaOriginOf = (options: MapOptions): string | null => {
  if (!options.mediaOrigin) return null
  try {
    const origin = new URL(options.mediaOrigin)
    if (origin.protocol === "https:") return origin.origin
    const local = origin.protocol === "http:" && origin.hostname === "localhost"
    return local && !options.production ? origin.origin : null
  } catch {
    return null
  }
}

const mediaUrl = (value: unknown, origin: string): string | null => {
  if (typeof value !== "string") return null
  try {
    const url = new URL(value)
    return url.origin === origin ? url.href : null
  } catch {
    return null
  }
}

const positive = (value: unknown): number | null =>
  typeof value === "number" && Number.isInteger(value) && value > 0
    ? value
    : null

const percent = (value: unknown): number | null =>
  typeof value === "number" && value >= 0 && value <= 100 ? value : null

export const mapImage = (
  value: unknown,
  options: MapOptions
): CmsImage | null => {
  const origin = mediaOriginOf(options)
  if (!origin || !isObject(value)) return null
  if (!isOneOf(value.mimeType, MEDIA_MIME_TYPES)) {
    return null
  }
  const url = mediaUrl(value.url, origin)
  const alt = text(value.alt)
  const width = positive(value.width)
  const height = positive(value.height)
  if (!url || !alt || !width || !height) return null

  const sources: CmsImageSource[] = [{ url, width }]
  const sizes = isObject(value.sizes) ? value.sizes : {}
  for (const name of ["thumbnail", "card", "hero"]) {
    const size = sizes[name]
    if (!isObject(size)) continue
    // A null url means the original is smaller than this size. The original covers it.
    const sizeUrl = mediaUrl(size.url, origin)
    const sizeWidth = positive(size.width)
    if (sizeUrl && sizeWidth && sizeWidth < width) {
      sources.push({ url: sizeUrl, width: sizeWidth })
    }
  }
  sources.sort((a, b) => a.width - b.width)

  const x = percent(value.focalX)
  const y = percent(value.focalY)
  const focal = x !== null && y !== null ? { x, y } : null

  return { url, alt, width, height, sources, focal }
}

// Links

export const mapLink = (value: unknown): CmsLink | null => {
  if (!isObject(value)) return null
  const label = text(value.label)
  if (!label || !isValidHref(value.href)) return null
  return {
    label,
    href: value.href,
    newTab: value.newTab === true,
    appearance: oneOf(value.appearance, [
      "primary",
      "outline",
      "link",
    ] as const),
  }
}

const mapLinks = (value: unknown, max: number): CmsLink[] =>
  array(value)
    .map(mapLink)
    .filter((link): link is CmsLink => link !== null)
    .slice(0, max)

// Rich text

// Deeper than any editor produces. Stops crafted JSON from exhausting the stack.
const MAX_DEPTH = 24

const ALIGNMENTS: readonly RichAlign[] = ["left", "center", "right", "justify"]

const align = (value: unknown): RichAlign | undefined =>
  isOneOf(value, ALIGNMENTS) ? value : undefined

const headingLevel = (tag: unknown): 2 | 3 | 4 | null => {
  switch (tag) {
    case "h2":
      return 2
    case "h3":
      return 3
    case "h4":
      return 4
    default:
      return null
  }
}

const mapRichNode = (node: unknown, depth: number): RichNode | null => {
  if (!isObject(node) || depth > MAX_DEPTH) return null
  const children = (): RichNode[] => mapRichNodes(node.children, depth + 1)

  switch (node.type) {
    case "text": {
      if (typeof node.text !== "string" || node.text === "") return null
      const format = typeof node.format === "number" ? node.format : 0
      return {
        kind: "text",
        text: node.text,
        bold: (format & 1) !== 0,
        italic: (format & 2) !== 0,
        strikethrough: (format & 4) !== 0,
        underline: (format & 8) !== 0,
        code: (format & 16) !== 0,
      }
    }
    case "linebreak":
      return { kind: "linebreak" }
    case "paragraph":
      return {
        kind: "paragraph",
        align: align(node.format),
        children: children(),
      }
    case "quote":
      return { kind: "quote", align: align(node.format), children: children() }
    case "heading": {
      const level = headingLevel(node.tag)
      return level
        ? {
            kind: "heading",
            level,
            align: align(node.format),
            children: children(),
          }
        : { kind: "paragraph", align: align(node.format), children: children() }
    }
    case "list":
      return {
        kind: "list",
        ordered: node.listType === "number",
        children: children(),
      }
    case "listitem":
      return { kind: "listitem", children: children() }
    case "link":
    case "autolink": {
      const fields = isObject(node.fields) ? node.fields : {}
      // A link outside the allowlist renders as plain text.
      if (!isValidHref(fields.url))
        return { kind: "fragment", children: children() }
      return {
        kind: "link",
        href: fields.url,
        newTab: fields.newTab === true,
        children: children(),
      }
    }
    default:
      // Other node types render their children without a wrapper.
      return { kind: "fragment", children: children() }
  }
}

const mapRichNodes = (value: unknown, depth: number): RichNode[] =>
  array(value)
    .map((node) => mapRichNode(node, depth))
    .filter((node): node is RichNode => node !== null)

export const mapRichText = (value: unknown): RichNode[] => {
  if (!isObject(value) || !isObject(value.root)) return []
  return mapRichNodes(value.root.children, 0)
}

/** The plain text of rich text, for structured data. */
export const richTextToPlain = (nodes: RichNode[]): string => {
  const parts: string[] = []
  const walk = (node: RichNode) => {
    if (node.kind === "text") parts.push(node.text)
    else if (node.kind === "linebreak") parts.push("\n")
    else {
      node.children.forEach(walk)
      if (node.kind !== "link" && node.kind !== "fragment") parts.push("\n")
    }
  }
  nodes.forEach(walk)
  return parts
    .join("")
    .replace(/\n{2,}/g, "\n")
    .trim()
}

// Blocks

const BACKGROUNDS: readonly Background[] = ["default", "muted", "dark", "brand"]

const KNOWN_BLOCKS = [
  "hero",
  "heroSlider",
  "quickOrder",
  "productRail",
  "categoryGrid",
  "richText",
  "mediaText",
  "ctaBand",
  "featureGrid",
  "faq",
  "signUp",
]

const mapBlock = (
  value: unknown,
  index: number,
  options: MapOptions
): CmsBlock | null => {
  if (!isObject(value) || typeof value.blockType !== "string") return null
  const common = {
    id: id(value.id, `block-${index}`),
    anchorId: isValidAnchor(value.anchorId) ? value.anchorId : null,
    background: oneOf(value.background, BACKGROUNDS),
  }

  switch (value.blockType) {
    case "hero": {
      const heading = text(value.heading)
      if (!heading) return null
      return {
        ...common,
        type: "hero",
        eyebrow: text(value.eyebrow),
        heading,
        body: text(value.body),
        links: mapLinks(value.links, 2),
        image: mapImage(value.image, options),
      }
    }
    case "heroSlider": {
      // A slide without its image (deleted in the CMS) is dropped, as is a slider left empty.
      const slides = array(value.slides)
        .filter(isObject)
        .slice(0, 6)
        .flatMap((slide, slideIndex): HeroSlide[] => {
          const heading = text(slide.heading)
          const image = mapImage(slide.image, options)
          if (!heading || !image) return []
          return [
            {
              id: id(slide.id, `slide-${slideIndex}`),
              heading,
              body: text(slide.body),
              links: mapLinks(slide.links, 2),
              image,
              mobileImage: mapImage(slide.mobileImage, options),
            },
          ]
        })
      if (!slides.length) return null
      return { ...common, type: "heroSlider", slides: uniqueIds(slides) }
    }
    case "quickOrder": {
      // A product no longer published has no handle: the block renders nothing.
      const productHandle = text(value.productHandle)
      if (!productHandle) return null
      const variantIds = [
        ...new Set(
          array(value.variantIds).filter(
            (variantId): variantId is string =>
              typeof variantId === "string" &&
              VARIANT_ID_PATTERN.test(variantId)
          )
        ),
      ].slice(0, MAX_QUICK_ORDER_VARIANTS)
      return {
        ...common,
        type: "quickOrder",
        heading: text(value.heading),
        productHandle,
        variantIds,
      }
    }
    case "productRail": {
      const heading = text(value.heading)
      if (!heading) return null
      let source: Extract<CmsBlock, { type: "productRail" }>["source"]
      if (value.source === "collection") {
        const handle = text(value.collectionHandle)
        if (!handle) return null
        source = { kind: "collection", handle }
      } else if (value.source === "category") {
        const handle = text(value.categoryHandle)
        if (!handle) return null
        source = { kind: "category", handle }
      } else if (value.source === "products") {
        const list = handles(value.productHandles, MAX_PRODUCTS)
        if (!list.length) return null
        source = { kind: "products", handles: list }
      } else {
        return null
      }
      return {
        ...common,
        type: "productRail",
        heading,
        badge: text(value.badge)?.slice(0, MAX_BADGE_LENGTH) ?? null,
        source,
        limit: clampCount(value.limit, MAX_PRODUCTS),
        viewAll: mapLink(value.viewAll),
      }
    }
    case "categoryGrid": {
      // Only a list saved empty means every top-level category. A missing list, or one with
      // nothing usable in it, drops the block.
      if (!Array.isArray(value.categoryHandles)) return null
      const list = handles(value.categoryHandles, MAX_CATEGORIES)
      if (value.categoryHandles.length && !list.length) return null
      return {
        ...common,
        type: "categoryGrid",
        heading: text(value.heading),
        style: oneOf(value.style, ["chips", "cards"] as const),
        handles: list,
      }
    }
    case "richText": {
      const content = mapRichText(value.content)
      if (!content.length) return null
      return {
        ...common,
        type: "richText",
        content,
        width: oneOf(value.width, ["narrow", "wide"] as const),
      }
    }
    case "mediaText": {
      const heading = text(value.heading)
      // The image is required: a deleted image drops the block.
      const image = mapImage(value.image, options)
      if (!heading || !image) return null
      return {
        ...common,
        type: "mediaText",
        heading,
        body: mapRichText(value.body),
        image,
        imagePosition: oneOf(value.imagePosition, ["left", "right"] as const),
        links: mapLinks(value.links, 2),
      }
    }
    case "ctaBand": {
      const heading = text(value.heading)
      const links = mapLinks(value.links, 2)
      if (!heading || !links.length) return null
      return {
        ...common,
        type: "ctaBand",
        heading,
        body: text(value.body),
        links,
      }
    }
    case "signUp": {
      const heading = text(value.heading)
      if (!heading) return null
      const benefits = array(value.benefits)
        .filter(isObject)
        .map((item, itemIndex) => ({
          id: id(item.id, `benefit-${itemIndex}`),
          text: text(item.text),
        }))
        .filter(
          (item): item is { id: string; text: string } => item.text !== null
        )
        .slice(0, 6)
      return {
        ...common,
        type: "signUp",
        heading,
        image: mapImage(value.image, options),
        quote: text(value.quote),
        attribution: text(value.attribution),
        benefits: uniqueIds(benefits),
        link: mapLinks(value.links, 1)[0] ?? null,
        signInPrompt: text(value.signInPrompt),
        signInLink: mapLink(value.signInLink),
      }
    }
    case "featureGrid": {
      const items = array(value.items)
        .filter(isObject)
        .map((item, itemIndex) => ({
          id: id(item.id, `item-${itemIndex}`),
          title: text(item.title),
          body: text(item.body),
        }))
        .filter(
          (item): item is { id: string; title: string; body: string | null } =>
            item.title !== null
        )
        .slice(0, 6)
      if (!items.length) return null
      return {
        ...common,
        type: "featureGrid",
        heading: text(value.heading),
        items: uniqueIds(items),
      }
    }
    case "faq": {
      const items = array(value.items)
        .filter(isObject)
        .map((item, itemIndex) => ({
          id: id(item.id, `item-${itemIndex}`),
          question: text(item.question),
          answer: mapRichText(item.answer),
        }))
        .filter(
          (
            item
          ): item is { id: string; question: string; answer: RichNode[] } =>
            item.question !== null && item.answer.length > 0
        )
      if (!items.length) return null
      return {
        ...common,
        type: "faq",
        heading: text(value.heading),
        intro: text(value.intro),
        contactLink: mapLink(value.contactLink),
        items: uniqueIds(items),
      }
    }
    default:
      return KNOWN_BLOCKS.includes(value.blockType)
        ? null
        : { ...common, type: "unknown", blockType: value.blockType }
  }
}

/** Maps one `pages` document. Returns null only when it isn't a page at all. */
export const mapPage = (
  value: unknown,
  options: MapOptions
): CmsPage | null => {
  if (!isObject(value)) return null
  const title = text(value.title)
  const slug = text(value.slug)
  if (typeof value.id !== "number" || !title || !slug) return null
  const seo = isObject(value.seo) ? value.seo : {}

  return {
    id: value.id,
    title,
    slug,
    blocks: uniqueIds(
      array(value.layout)
        .map((block, index) => mapBlock(block, index, options))
        .filter((block): block is CmsBlock => block !== null)
    ),
    seo: {
      title: text(seo.title),
      description: text(seo.description),
      image: mapImage(seo.image, options),
      noIndex: seo.noIndex === true,
    },
  }
}

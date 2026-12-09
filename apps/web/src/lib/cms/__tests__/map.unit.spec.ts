import { describe, expect, it } from "vitest"

import {
  mapImage,
  mapLink,
  mapPage,
  mapRichText,
  richTextToPlain,
} from "../map"
import type { CmsBlock } from "../types"
import {
  MEDIA_ORIGIN,
  common,
  contractExample,
  image,
  lexical,
  page,
  paragraph,
  textNode,
} from "./fixtures"

const options = { mediaOrigin: MEDIA_ORIGIN, production: true }

const blocks = (layout: unknown[]): CmsBlock[] => {
  const mapped = mapPage(page(layout), options)
  if (!mapped) throw new Error("page did not map")
  return mapped.blocks
}

describe("mapPage", () => {
  it("maps every block of the contract's example", () => {
    const example = contractExample()
    const mapped = mapPage(example, options)
    const layout = "layout" in example ? example.layout : []
    const types = Array.isArray(layout)
      ? layout.map((block: unknown) =>
          typeof block === "object" && block !== null && "blockType" in block
            ? block.blockType
            : null
        )
      : []
    expect(types.length).toBeGreaterThan(0)
    expect(mapped?.blocks.map((block) => block.type)).toEqual(types)
  })

  it("maps one of each block", () => {
    const link = {
      label: "Shop",
      href: "/store",
      newTab: false,
      appearance: "primary",
    }
    const mapped = blocks([
      { ...common("hero"), heading: "Hello", links: [link], image: image() },
      {
        ...common("heroSlider"),
        slides: [
          {
            id: "s",
            heading: "Slide",
            body: null,
            links: [link],
            image: image(),
          },
        ],
      },
      {
        ...common("productRail"),
        heading: "New",
        source: "products",
        productHandles: ["a", "b"],
        limit: 4,
        viewAll: null,
      },
      {
        ...common("categoryGrid"),
        heading: null,
        style: "cards",
        categoryHandles: [],
      },
      {
        ...common("richText"),
        content: lexical(paragraph(textNode("Hi"))),
        width: "wide",
      },
      {
        ...common("mediaText"),
        heading: "About",
        body: null,
        image: image(),
        imagePosition: "right",
        links: [],
      },
      { ...common("ctaBand"), heading: "Join", body: null, links: [link] },
      {
        ...common("featureGrid"),
        heading: null,
        items: [{ id: "f", title: "Fast" }],
      },
      {
        ...common("faq"),
        heading: "FAQ",
        items: [
          {
            id: "q",
            question: "Why?",
            answer: lexical(paragraph(textNode("Because"))),
          },
        ],
      },
    ])
    expect(mapped.map((block) => block.type)).toEqual([
      "hero",
      "heroSlider",
      "productRail",
      "categoryGrid",
      "richText",
      "mediaText",
      "ctaBand",
      "featureGrid",
      "faq",
    ])
  })

  it("keeps an unknown block type as a placeholder and drops broken known blocks", () => {
    const mapped = blocks([
      { ...common("newThing"), anything: 1 },
      { ...common("hero"), heading: "", links: [] },
      {
        ...common("productRail"),
        heading: "X",
        source: "bestsellers",
        limit: 4,
      },
      {
        ...common("mediaText"),
        heading: "Gone",
        image: null,
        imagePosition: "left",
        links: [],
      },
      "not a block",
    ])
    expect(mapped).toEqual([
      expect.objectContaining({ type: "unknown", blockType: "newThing" }),
    ])
  })

  it("drops hero slides without an image or heading, and a slider left empty", () => {
    const slide = (id: string, extra: object) => ({
      id,
      heading: id,
      body: null,
      links: [],
      image: image(),
      ...extra,
    })
    const [slider, ...rest] = blocks([
      {
        ...common("heroSlider", "a"),
        slides: [slide("keep", {}), slide("gone", { image: null })],
      },
      {
        ...common("heroSlider", "b"),
        slides: [slide("empty", { heading: "" })],
      },
    ])
    expect(rest).toEqual([])
    expect(slider).toMatchObject({
      type: "heroSlider",
      slides: [{ id: "keep", heading: "keep" }],
    })
  })

  it("treats only a category list saved empty as every category", () => {
    const mapped = blocks([
      { ...common("categoryGrid", "a"), style: "chips", categoryHandles: [] },
      {
        ...common("categoryGrid", "b"),
        style: "chips",
        categoryHandles: ["", 3],
      },
      { ...common("categoryGrid", "c"), style: "chips" },
    ])
    expect(mapped.map((block) => block.id)).toEqual(["a"])
  })

  it("gives repeated block and item ids a suffix", () => {
    const mapped = blocks([
      {
        ...common("categoryGrid", "block-1"),
        style: "chips",
        categoryHandles: [],
      },
      {
        ...common("categoryGrid", "__proto__"),
        style: "chips",
        categoryHandles: [],
      },
      {
        ...common("featureGrid", "block-1"),
        items: [
          { id: "x", title: "A" },
          { id: "x", title: "B" },
        ],
      },
    ])
    expect(mapped.map((block) => block.id)).toEqual([
      "block-1",
      "block-1-2",
      "block-1-3",
    ])
    const grid = mapped[2]
    expect(grid.type === "featureGrid" && grid.items.map((i) => i.id)).toEqual([
      "x",
      "x-2",
    ])
  })

  it("replaces ids that aren't plain", () => {
    const mapped = blocks([
      {
        ...common("categoryGrid", "__proto__"),
        style: "chips",
        categoryHandles: [],
      },
      {
        ...common("categoryGrid", "abc_1-2"),
        style: "chips",
        categoryHandles: [],
      },
    ])
    expect(mapped.map((block) => block.id)).toEqual(["block-0", "abc_1-2"])
  })

  it("falls back to the first value for unknown presentational enums", () => {
    const [block] = blocks([
      {
        ...common("categoryGrid"),
        background: "neon",
        style: "carousel",
        categoryHandles: [],
      },
    ])
    expect(block).toMatchObject({ background: "default", style: "chips" })
  })

  it("only keeps an anchorId that matches the pattern", () => {
    const [good, bad] = blocks([
      {
        ...common("ctaBand", "a"),
        anchorId: "contact-us",
        heading: "A",
        links: [{ label: "x", href: "#a", newTab: false, appearance: "link" }],
      },
      {
        ...common("ctaBand", "b"),
        anchorId: '"><script>',
        heading: "B",
        links: [{ label: "x", href: "#a", newTab: false, appearance: "link" }],
      },
    ])
    expect(good.anchorId).toBe("contact-us")
    expect(bad.anchorId).toBeNull()
  })

  it("clamps limits and handle lists before Medusa is called", () => {
    const [rail, grid] = blocks([
      {
        ...common("productRail"),
        heading: "Many",
        source: "products",
        productHandles: Array.from({ length: 30 }, (_, i) => `p${i}`),
        limit: 500,
      },
      {
        ...common("categoryGrid"),
        style: "chips",
        categoryHandles: Array.from({ length: 40 }, (_, i) => `c${i}`),
      },
    ])
    expect(rail).toMatchObject({ limit: 12 })
    expect(rail.type === "productRail" && rail.source).toMatchObject({
      handles: expect.arrayContaining(["p0"]),
    })
    expect(
      rail.type === "productRail" &&
        rail.source.kind === "products" &&
        rail.source.handles
    ).toHaveLength(12)
    expect(grid.type === "categoryGrid" && grid.handles).toHaveLength(24)
  })

  it("maps SEO and refuses a document that isn't a page", () => {
    const mapped = mapPage(
      page([], {
        seo: {
          title: "Sale",
          description: "Big",
          image: image(),
          noIndex: true,
        },
      }),
      options
    )
    expect(mapped?.seo).toMatchObject({
      title: "Sale",
      description: "Big",
      noIndex: true,
    })
    expect(mapped?.seo.image?.url).toBe(`${MEDIA_ORIGIN}/a.jpg`)
    expect(mapPage({ id: "7", title: "x", slug: "x" }, options)).toBeNull()
    expect(mapPage(null, options)).toBeNull()
  })
})

describe("mapLink", () => {
  it.each([
    "javascript:alert(1)",
    "http://example.com",
    "//evil.example",
    "/\\evil.example",
    "data:text/html,hi",
    "relative/path",
    " /store",
  ])("refuses %s", (href) => {
    expect(
      mapLink({ label: "x", href, newTab: false, appearance: "primary" })
    ).toBeNull()
  })

  it.each([
    "/store",
    "/products/shirt?x=1#top",
    "#faq",
    "https://example.com",
    "mailto:a@b.c",
    "tel:+45 12 34",
  ])("accepts %s", (href) => {
    expect(
      mapLink({ label: "x", href, newTab: true, appearance: "odd" })
    ).toEqual({
      label: "x",
      href,
      newTab: true,
      appearance: "primary",
    })
  })
})

describe("mapImage", () => {
  it("builds sources from generated sizes, skipping missing ones", () => {
    expect(mapImage(image(), options)?.sources.map((s) => s.width)).toEqual([
      400, 800, 2400,
    ])
  })

  it("drops images from another origin, unknown types and missing fields", () => {
    expect(
      mapImage(image({ url: "https://evil.example/a.jpg" }), options)
    ).toBeNull()
    expect(mapImage(image({ mimeType: "image/svg+xml" }), options)).toBeNull()
    expect(mapImage(image({ alt: "" }), options)).toBeNull()
    expect(
      mapImage(image(), { mediaOrigin: undefined, production: false })
    ).toBeNull()
    const sized = mapImage(
      image({
        sizes: { card: { url: "https://evil.example/c.jpg", width: 800 } },
      }),
      options
    )
    expect(sized?.sources.map((s) => s.url)).toEqual([`${MEDIA_ORIGIN}/a.jpg`])
  })

  it("accepts http://localhost media only outside production", () => {
    const local = image({
      url: "http://localhost:8001/api/media/file/a.jpg",
      sizes: {},
    })
    const origin = "http://localhost:8001"
    expect(
      mapImage(local, { mediaOrigin: origin, production: false })
    ).not.toBeNull()
    expect(
      mapImage(local, { mediaOrigin: origin, production: true })
    ).toBeNull()
  })

  it("keeps a focal point only when both values are percentages", () => {
    expect(mapImage(image({ focalX: 20, focalY: 75 }), options)?.focal).toEqual(
      { x: 20, y: 75 }
    )
    expect(mapImage(image(), options)?.focal).toBeNull()
    expect(
      mapImage(image({ focalX: 120, focalY: 50 }), options)?.focal
    ).toBeNull()
    expect(
      mapImage(image({ focalX: 50, focalY: null }), options)?.focal
    ).toBeNull()
  })
})

describe("heroSlider mobile image", () => {
  const slider = (slide: Record<string, unknown>) =>
    mapPage(
      page([
        {
          ...common("heroSlider"),
          slides: [{ id: "s", heading: "Slide", links: [], ...slide }],
        },
      ]),
      options
    )?.blocks[0]

  it("maps the mobile image, and a missing one is null", () => {
    const withMobile = slider({ image: image(), mobileImage: image() })
    expect(
      withMobile?.type === "heroSlider" && withMobile.slides[0].mobileImage
    ).toMatchObject({ alt: expect.any(String) })
    const without = slider({ image: image(), mobileImage: null })
    expect(
      without?.type === "heroSlider" && without.slides[0].mobileImage
    ).toBeNull()
  })

  it("still drops a slide whose desktop image is missing", () => {
    expect(slider({ image: null, mobileImage: image() })).toBeUndefined()
  })
})

describe("mapRichText", () => {
  it("maps supported nodes and text formats", () => {
    const nodes = mapRichText(
      lexical(
        {
          type: "heading",
          tag: "h2",
          format: "center",
          children: [textNode("Title", 1 | 16)],
        },
        {
          type: "list",
          listType: "number",
          children: [{ type: "listitem", children: [textNode("One")] }],
        },
        { type: "quote", format: "evil; color:red", children: [textNode("Q")] }
      )
    )
    expect(nodes[0]).toMatchObject({
      kind: "heading",
      level: 2,
      align: "center",
      children: [{ kind: "text", bold: true, code: true, italic: false }],
    })
    expect(nodes[1]).toMatchObject({ kind: "list", ordered: true })
    expect(nodes[2]).toMatchObject({ kind: "quote", align: undefined })
  })

  it("turns other heading tags into paragraphs and unknown nodes into their children", () => {
    const nodes = mapRichText(
      lexical(
        { type: "heading", tag: "script", children: [textNode("x")] },
        { type: "upload", value: { id: 1 }, children: [textNode("kept")] }
      )
    )
    expect(nodes.map((node) => node.kind)).toEqual(["paragraph", "fragment"])
    expect(richTextToPlain(nodes)).toBe("x\nkept")
  })

  it("renders links outside the allowlist as plain text", () => {
    const [p] = mapRichText(
      lexical(
        paragraph(
          {
            type: "link",
            fields: { url: "javascript:alert(1)" },
            children: [textNode("bad")],
          },
          {
            type: "autolink",
            fields: { url: "https://ok.example", newTab: true },
            children: [textNode("ok")],
          }
        )
      )
    )
    expect(p.kind === "paragraph" && p.children).toEqual([
      {
        kind: "fragment",
        children: [expect.objectContaining({ text: "bad" })],
      },
      {
        kind: "link",
        href: "https://ok.example",
        newTab: true,
        children: [expect.objectContaining({ text: "ok" })],
      },
    ])
  })

  it("stops at a depth no editor produces", () => {
    let node: Record<string, unknown> = textNode("deep")
    for (let i = 0; i < 5000; i++)
      node = { type: "paragraph", children: [node] }
    expect(() => mapRichText(lexical(node))).not.toThrow()
    expect(richTextToPlain(mapRichText(lexical(node)))).toBe("")
  })

  it("returns nothing for something that isn't Lexical JSON", () => {
    expect(mapRichText("<b>hi</b>")).toEqual([])
    expect(mapRichText({ root: "x" })).toEqual([])
  })
})

describe("quickOrder", () => {
  const quickOrder = (value: Record<string, unknown>) =>
    mapPage(page([{ ...common("quickOrder"), ...value }]), options)?.blocks[0]

  it("keeps valid, unique variant ids in order and drops a block without a product", () => {
    expect(
      quickOrder({
        heading: null,
        productHandle: "crew",
        variantIds: ["variant_b", "variant_a", "variant_b", "bad id", 7],
      })
    ).toMatchObject({
      type: "quickOrder",
      productHandle: "crew",
      variantIds: ["variant_b", "variant_a"],
    })
    expect(quickOrder({ productHandle: null, variantIds: [] })).toBeUndefined()
  })
})

describe("productRail badge", () => {
  const rail = (badge: unknown) =>
    mapPage(
      page([
        {
          ...common("productRail"),
          heading: "Best sellers",
          badge,
          source: "products",
          productHandles: ["crew"],
          limit: 4,
        },
      ]),
      options
    )?.blocks[0]

  it("keeps a short label and treats a blank one as none", () => {
    expect(rail("Bestseller")).toMatchObject({ badge: "Bestseller" })
    expect(rail("  ")).toMatchObject({ badge: null })
    expect(rail(undefined)).toMatchObject({ badge: null })
    expect(rail("x".repeat(40))).toMatchObject({ badge: "x".repeat(24) })
  })
})

describe("signUp", () => {
  const signUp = (value: Record<string, unknown>) =>
    mapPage(page([{ ...common("signUp"), ...value }]), options)?.blocks[0]

  it("keeps benefits with text, the first apply link and an optional sign-in link", () => {
    expect(
      signUp({
        heading: "Open a trade account",
        image: null,
        quote: "Re-orders take two minutes now.",
        benefits: [
          { id: "a", text: "Company pricing" },
          { id: "b", text: " " },
        ],
        links: [
          {
            label: "Apply",
            href: "/account",
            newTab: false,
            appearance: "primary",
          },
          { label: "Extra", href: "/store", newTab: false, appearance: "link" },
        ],
        signInPrompt: "Already trading with us?",
        signInLink: null,
      })
    ).toMatchObject({
      type: "signUp",
      image: null,
      benefits: [{ id: "a", text: "Company pricing" }],
      link: { label: "Apply", href: "/account" },
      signInLink: null,
    })
    expect(signUp({ heading: " ", benefits: [], links: [] })).toBeUndefined()
  })
})

describe("faq intro", () => {
  it("maps the optional intro and contact link", () => {
    const faq = mapPage(
      page([
        {
          ...common("faq"),
          heading: "Questions",
          intro: "Our trade desk answers in minutes.",
          contactLink: {
            label: "Talk to the trade desk",
            href: "/contact",
            newTab: false,
            appearance: "outline",
          },
          items: [
            {
              id: "q1",
              question: "Is there a minimum order?",
              answer: lexical(paragraph(textNode("No."))),
            },
          ],
        },
      ]),
      options
    )?.blocks[0]
    expect(faq).toMatchObject({
      intro: "Our trade desk answers in minutes.",
      contactLink: { label: "Talk to the trade desk", href: "/contact" },
    })
  })
})

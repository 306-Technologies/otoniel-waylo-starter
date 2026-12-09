import { createElement, type ReactNode } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"

import RichText from "@/modules/cms/components/rich-text"
import { cmsPageHead, jsonLd } from "../head"
import { mapPage, mapRichText } from "../map"
import { common, lexical, page, paragraph, textNode } from "./fixtures"

// The real component needs a router. The test only checks what reaches the DOM.
vi.mock("@/modules/common/components/localized-client-link", () => ({
  default: ({ href, children }: { href: string; children: ReactNode }) =>
    createElement("a", { href: `/dk${href}` }, children),
}))

const render = (value: unknown) =>
  renderToStaticMarkup(createElement(RichText, { nodes: mapRichText(value) }))

describe("rich text renderer", () => {
  it("never puts CMS strings into tags, attributes or raw HTML", () => {
    const html = render(
      lexical(
        {
          type: "heading",
          tag: "img src=x onerror=alert(1)",
          children: [textNode("<script>alert(1)</script>")],
        },
        { type: "script", children: [textNode("still text")] },
        paragraph(
          {
            type: "link",
            fields: { url: "javascript:alert(1)" },
            children: [textNode("bad link")],
          },
          {
            type: "text",
            text: "x",
            format: "onclick=alert(1)",
            style: "background:url(x)",
          }
        )
      )
    )
    expect(html).not.toMatch(/<script|<img|onerror|onclick|javascript:|style=/)
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;")
    expect(html).toContain("still text")
    expect(html).toContain("bad link")
  })

  it("adds the country code to storefront paths and rel to new-tab links", () => {
    const html = render(
      lexical(
        paragraph(
          {
            type: "link",
            fields: { url: "/store" },
            children: [textNode("Shop")],
          },
          {
            type: "link",
            fields: { url: "https://example.com", newTab: true },
            children: [textNode("Out")],
          }
        )
      )
    )
    expect(html).toContain('href="/dk/store"')
    expect(html).toMatch(
      /<a href="https:\/\/example\.com"[^>]* target="_blank" rel="noopener noreferrer">/
    )
  })

  it("renders headings h2 to h4 and lists", () => {
    const html = render(
      lexical(
        { type: "heading", tag: "h3", children: [textNode("Sub")] },
        {
          type: "list",
          listType: "bullet",
          children: [{ type: "listitem", children: [textNode("a")] }],
        }
      )
    )
    expect(html).toMatch(/^<div[^>]*><h3[^>]*>.*Sub.*<\/h3><ul[^>]*><li>/)
  })
})

describe("page head", () => {
  it("escapes < in JSON-LD so an editor can't close the script", () => {
    expect(
      jsonLd({ text: "</script><script>alert(1)</script>" })
    ).not.toContain("<")
  })

  it("adds FAQ structured data, robots and titles", () => {
    const mapped = mapPage(
      page(
        [
          {
            ...common("faq"),
            heading: null,
            items: [
              {
                id: "q",
                question: "Why </script>?",
                answer: lexical(paragraph(textNode("Because"))),
              },
            ],
          },
        ],
        {
          seo: { title: null, description: "Desc", image: null, noIndex: true },
        }
      ),
      { mediaOrigin: undefined, production: true }
    )
    if (!mapped) throw new Error("page did not map")
    const head = cmsPageHead(mapped, { home: false })
    expect(head.meta).toContainEqual({ name: "robots", content: "noindex" })
    expect(head.meta).toContainEqual({ name: "description", content: "Desc" })
    expect(head.meta[0].title).toMatch(/^Spring sale \| /)
    expect(head.scripts).toHaveLength(1)
    expect(head.scripts[0].children).not.toContain("</script>")
    expect(JSON.parse(head.scripts[0].children)).toMatchObject({
      "@type": "FAQPage",
      mainEntity: [
        { name: "Why </script>?", acceptedAnswer: { text: "Because" } },
      ],
    })
  })
})

import { STORE_NAME } from "@/lib/brand"
import { richTextToPlain } from "./map"
import type { CmsPage } from "./types"

/**
 * JSON for an inline `<script type="application/ld+json">`. Escaping `<` stops an editor's
 * text from closing the script (docs/specs/content/README.md, "Structured data").
 */
export const jsonLd = (data: unknown): string =>
  JSON.stringify(data).replace(/</g, "\\u003c")

const faqStructuredData = (page: CmsPage) => {
  const questions = page.blocks.flatMap((block) =>
    block.type === "faq" ? block.items : []
  )
  if (!questions.length) return null
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: questions.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: richTextToPlain(item.answer) },
    })),
  }
}

/** `head()` for a CMS page: title, description, robots, Open Graph and FAQ structured data. */
export function cmsPageHead(page: CmsPage, { home }: { home: boolean }) {
  const title = home
    ? page.seo.title ?? STORE_NAME
    : `${page.seo.title ?? page.title} | ${STORE_NAME}`
  const meta: Record<string, string>[] = [
    { title },
    { property: "og:title", content: title },
  ]
  if (page.seo.description) {
    meta.push(
      { name: "description", content: page.seo.description },
      { property: "og:description", content: page.seo.description }
    )
  }
  if (page.seo.image) {
    meta.push({ property: "og:image", content: page.seo.image.url })
  }
  if (page.seo.noIndex) meta.push({ name: "robots", content: "noindex" })

  const faq = faqStructuredData(page)
  const scripts = faq
    ? [{ type: "application/ld+json", children: jsonLd(faq) }]
    : []
  return { meta, scripts }
}

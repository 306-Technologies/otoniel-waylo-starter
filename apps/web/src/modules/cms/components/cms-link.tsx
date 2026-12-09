import type { Background, CmsLink as Link } from "@/lib/cms/types"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import type { ReactNode } from "react"
import { useSectionBackground } from "./section"

const BASE =
  "inline-flex items-center rounded px-4 py-2.5 text-sm font-medium transition-colors outline-none focus-visible:shadow-focus"

// On a brand background a brand button would vanish, so it inverts there.
const primary = (background: Background) =>
  background === "brand"
    ? `${BASE} bg-background text-foreground hover:bg-background/90`
    : `${BASE} bg-primary text-primary-foreground hover:bg-primary/90`

const CLASSES = {
  primary,
  outline: () => `${BASE} border border-current hover:opacity-80`,
  link: () =>
    "inline-flex items-center text-sm font-medium underline underline-offset-4 hover:no-underline outline-none focus-visible:shadow-focus",
}

/**
 * A link from the CMS, already checked against the allowlist by the mapping layer.
 * `/path` goes through the router with the country code; `#anchor`, `https:`, `mailto:` and
 * `tel:` are plain anchors.
 */
export function Href({
  href,
  newTab,
  className,
  children,
}: {
  href: string
  newTab: boolean
  className?: string
  children: ReactNode
}) {
  const target = newTab ? { target: "_blank", rel: "noopener noreferrer" } : {}
  if (href.startsWith("/")) {
    return (
      <LocalizedClientLink href={href} className={className} {...target}>
        {children}
      </LocalizedClientLink>
    )
  }
  return (
    <a href={href} className={className} {...target}>
      {children}
    </a>
  )
}

export function CmsLinks({ links }: { links: Link[] }) {
  const background = useSectionBackground()
  if (!links.length) return null
  return (
    <div className="flex flex-wrap items-center gap-3">
      {links.map((link, index) => (
        <Href
          key={index}
          href={link.href}
          newTab={link.newTab}
          className={CLASSES[link.appearance](background)}
        >
          {link.label}
        </Href>
      ))}
    </div>
  )
}

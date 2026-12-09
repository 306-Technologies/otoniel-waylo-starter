import { cn } from "@waylo-commerce/ui/lib/utils"
import type { CmsImage as Image, CmsLink } from "@/lib/cms/types"
import { ArrowRightIcon } from "@/modules/layout/components/icons"
import CmsImage from "./cms-image"
import { Href } from "./cms-link"

const BUTTON =
  "inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold outline-none transition-colors duration-150 ease-emphasized focus-visible:ring-2 focus-visible:ring-white motion-reduce:transition-none"

// The panel sits on a photo or the dark secondary colour, so its text and buttons are always
// light. White here is drawn on a darkened image, not a theme colour.
const LINK_CLASSES: Record<CmsLink["appearance"], string> = {
  primary: `${BUTTON} bg-white text-black hover:bg-white/90`,
  outline: `${BUTTON} border border-white/35 bg-white/15 text-white backdrop-blur-sm hover:bg-white/25`,
  link: "inline-flex items-center text-sm font-semibold text-white underline underline-offset-4 outline-none hover:no-underline focus-visible:ring-2 focus-visible:ring-white",
}

/**
 * One hero panel: a full-bleed image darkened towards the bottom, with the heading, text and
 * links over it. Without an image it uses the theme's dark secondary colour.
 *
 * `fluid` keeps a fixed aspect ratio and sizes type and spacing in container units (`cqw`), so
 * the panel looks the same at every width. The parent must set `container-type: inline-size`.
 * The box only grows past its ratio if the copy can't fit (`overflow-clip` keeps the
 * aspect-ratio minimum size, `overflow-hidden` would cut the copy off).
 */
export default function HeroPanel({
  eyebrow,
  heading,
  headingLevel,
  body,
  links,
  image,
  mobileImage,
  priority,
  sizes,
  fluid = false,
  className,
  contentClassName,
  imageClassName,
}: {
  eyebrow?: string | null
  heading: string
  headingLevel: "h1" | "h2"
  body: string | null
  links: CmsLink[]
  image: Image | null
  /** Replaces `image` on phones. */
  mobileImage?: Image | null
  priority: boolean
  /** How wide the panel is drawn, for the image's srcset. */
  sizes: string
  fluid?: boolean
  className?: string
  contentClassName?: string
  imageClassName?: string
}) {
  const Heading = headingLevel
  return (
    <div
      className={cn(
        "relative isolate flex flex-col justify-end rounded-3xl bg-secondary text-white",
        fluid
          ? "hero-ratio overflow-clip px-[clamp(1.5rem,4.5cqw,3.5rem)] pb-[clamp(2rem,4.5cqw,3.5rem)] pt-10"
          : "min-h-[440px] overflow-hidden px-6 pb-8 pt-10 small:h-[560px] small:px-12 small:pb-11",
        className
      )}
    >
      {image && (
        <>
          <CmsImage
            image={image}
            mobile={mobileImage}
            mobileSizes="90vw"
            sizes={sizes}
            priority={priority}
            className={cn(
              "absolute inset-0 -z-10 size-full object-cover",
              imageClassName
            )}
          />
          <div
            aria-hidden
            className="absolute inset-0 -z-10 bg-gradient-to-b from-transparent from-25% via-black/25 via-55% to-black/75"
          />
        </>
      )}
      <div
        className={cn(
          "flex flex-col items-start",
          fluid ? "gap-[clamp(1rem,1.6cqw,1.5rem)]" : "gap-5",
          contentClassName
        )}
      >
        {eyebrow && <p className="eyebrow text-white/80">{eyebrow}</p>}
        <Heading
          className={cn(
            "heading-display",
            // Fluid: sized by the slide, not the screen. A utility, so it beats the scale's size.
            fluid ? "max-w-[6.7em] text-[clamp(2rem,7cqw,6rem)]" : "max-w-lg"
          )}
        >
          {heading}
        </Heading>
        {body && (
          <p
            className={cn(
              "lead whitespace-pre-line text-white/85",
              fluid
                ? "max-w-[28em] text-[clamp(0.9375rem,1.45cqw,1.25rem)]"
                : "max-w-md"
            )}
          >
            {body}
          </p>
        )}
        {links.length > 0 && (
          <div className="flex flex-wrap items-center gap-2.5">
            {links.map((link, index) => (
              <Href
                key={index}
                href={link.href}
                newTab={link.newTab}
                className={LINK_CLASSES[link.appearance]}
              >
                {link.label}
                {link.appearance === "primary" && <ArrowRightIcon />}
              </Href>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

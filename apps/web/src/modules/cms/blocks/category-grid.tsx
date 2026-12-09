import type { CategoryGridBlock } from "@/lib/cms/types"
import type { GridCategory } from "@/lib/data/server/cms-commerce"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
} from "@/modules/layout/components/icons"
import CmsImage from "../components/cms-image"
import Section from "../components/section"

const FOCUS = "outline-none focus-visible:shadow-focus"
const EASE = "ease-emphasized motion-reduce:transition-none"
// Lines and tiles mix the section's text colour, so they work on every section background.
const LINE = "border-[color-mix(in_srgb,currentColor_12%,transparent)]"
const TILE = "bg-[color-mix(in_srgb,currentColor_7%,transparent)]"

const itemCount = (count: number) =>
  `${String(count).padStart(2, "0")} ${count === 1 ? "item" : "items"}`

/**
 * Categories as chips, or (`cards`) as an index list: thumbnail, name, item count and arrow in
 * up to three columns, filled top to bottom. Columns follow the list's width (`.category-index`
 * in globals.css). Thumbnails are the category's featured image from
 * the admin, else the CMS category's image; counts come from Medusa. Either is left out when it
 * can't be read.
 */
export default function CategoryGrid({
  block,
  categories,
  total,
}: {
  block: CategoryGridBlock
  categories: GridCategory[]
  /** Top-level categories in the store, for the "All categories" link. */
  total: number | null
}) {
  if (!categories.length) return null

  if (block.style === "chips") {
    return (
      <Section anchorId={block.anchorId} background={block.background}>
        {block.heading && (
          <h2 className="heading-section mb-6">{block.heading}</h2>
        )}
        <ul className="flex flex-wrap gap-2">
          {categories.map((category) => (
            <li key={category.id}>
              <LocalizedClientLink
                href={`/categories/${category.handle}`}
                className={`inline-flex rounded-full border border-current px-4 py-2 text-sm hover:opacity-80 ${FOCUS}`}
              >
                {category.name}
              </LocalizedClientLink>
            </li>
          ))}
        </ul>
      </Section>
    )
  }

  return (
    <Section
      anchorId={block.anchorId}
      background={block.background}
      label={block.heading ?? undefined}
      className="category-index flex flex-col gap-7"
    >
      <div className="flex sm:flex-row flex-col flex-wrap items-start justify-start sm:items-end sm:justify-between gap-x-6 gap-y-4">
        {block.heading && <h2 className="heading-section">{block.heading}</h2>}
        <LocalizedClientLink
          href="/store"
          className={`group sm:ml-auto inline-flex items-center gap-1.5 text-sm font-semibold ${FOCUS}`}
        >
          {total ? `All ${total} categories` : "All categories"}
          <ArrowRightIcon
            className={`transition-transform duration-200 group-hover:translate-x-0.5 ${EASE}`}
          />
        </LocalizedClientLink>
      </div>

      <ul className="category-index-list gap-x-10">
        {categories.map((category) => (
          <li key={category.id} className="break-inside-avoid">
            <LocalizedClientLink
              href={`/categories/${category.handle}`}
              className={`group flex items-center gap-4 border-t py-3.5 ${LINE} ${FOCUS}`}
            >
              <span
                // Featured images are often transparent product cut-outs, so they sit on white.
                className={`relative flex h-20 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl ${
                  category.featuredImage ? "bg-white" : TILE
                }`}
              >
                {category.featuredImage ? (
                  // The category's name sits beside it, so the image is decorative.
                  <img
                    src={category.featuredImage}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className={`absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-105 ${EASE}`}
                  />
                ) : category.image ? (
                  <CmsImage
                    image={category.image}
                    sizes="64px"
                    className={`absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-105 ${EASE}`}
                  />
                ) : (
                  <span
                    aria-hidden
                    className="font-display text-2xl opacity-40"
                  >
                    {category.name.charAt(0)}
                  </span>
                )}
              </span>
              <span className="category-index-text min-w-0 flex-1">
                <span className="heading-subsection category-index-name min-w-0 flex-1 break-words">
                  {category.name}
                </span>
                {category.productCount !== null && (
                  <span className="label-mono shrink-0 whitespace-nowrap opacity-60">
                    {itemCount(category.productCount)}
                  </span>
                )}
              </span>
              <ArrowUpRightIcon
                size={18}
                className={`shrink-0 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 ${EASE}`}
              />
            </LocalizedClientLink>
          </li>
        ))}
      </ul>
    </Section>
  )
}

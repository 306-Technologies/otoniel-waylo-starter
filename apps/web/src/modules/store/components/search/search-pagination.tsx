import { cn } from "@waylo-commerce/ui/lib/utils"
import type {
  InfiniteHitsCache,
  InfiniteHitsCachedHits,
} from "instantsearch.js/es/connectors/infinite-hits/connectInfiniteHits"
import { ArrowLeftIcon, ArrowRightIcon } from "lucide-react"
import { usePagination, useStats } from "react-instantsearch"

import type { ProductHit } from "@/modules/layout/components/search/hit"

/**
 * Infinite hits keep every page loaded for the current filters. "Load more" appends the next
 * page; a page number clears this cache first, so the grid starts again at that page instead
 * of joining it onto the pages above.
 */
// The cache is keyed on the search without its page, like instantsearch's own.
const keyOf = (state: object) => JSON.stringify({ ...state, page: undefined })

export const createPageCache = () => {
  let entry: {
    key: string
    hits: InfiniteHitsCachedHits<ProductHit>
  } | null = null
  const cache: InfiniteHitsCache<ProductHit> & { clear: () => void } = {
    read: ({ state }) =>
      entry && entry.key === keyOf(state) ? entry.hits : null,
    write: ({ state, hits }) => {
      entry = { key: keyOf(state), hits }
    },
    clear: () => {
      entry = null
    },
  }
  return cache
}

const FOCUS = "outline-none focus-visible:shadow-focus"

/**
 * The results footer (Figma "Pagination"): how many are shown with a progress bar, "Load more"
 * in the middle and page numbers on the right.
 */
const SearchPagination = ({
  shown,
  isLastPage,
  onLoadMore,
  onClearPages,
}: {
  shown: number
  isLastPage: boolean
  onLoadMore: () => void
  onClearPages: () => void
}) => {
  const { nbHits, hitsPerPage } = useStats()
  const { pages, currentRefinement, nbPages, refine } = usePagination({
    padding: 1,
  })

  if (!nbHits) {
    return null
  }

  const goTo = (page: number) => {
    onClearPages()
    refine(page)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const pageButton = (page: number) => {
    const current = page === currentRefinement
    return (
      <button
        key={page}
        type="button"
        onClick={() => goTo(page)}
        aria-current={current ? "page" : undefined}
        disabled={current}
        className={cn(
          "min-w-8 rounded-lg px-3 py-2 font-mono text-sm font-medium",
          FOCUS,
          current
            ? "bg-foreground text-background"
            : "hover:bg-muted text-foreground"
        )}
      >
        {page + 1}
      </button>
    )
  }

  const gap = (key: string) => (
    <span key={key} aria-hidden className="px-3 py-2 font-mono text-sm">
      …
    </span>
  )

  const arrow = (direction: "previous" | "next") => {
    const page =
      direction === "previous" ? currentRefinement - 1 : currentRefinement + 1
    const Icon = direction === "previous" ? ArrowLeftIcon : ArrowRightIcon
    return (
      <button
        type="button"
        onClick={() => goTo(page)}
        disabled={page < 0 || page >= nbPages}
        aria-label={direction === "previous" ? "Previous page" : "Next page"}
        className={cn(
          "rounded-lg p-2 text-foreground hover:bg-muted disabled:pointer-events-none disabled:text-muted-foreground/60",
          FOCUS
        )}
      >
        <Icon aria-hidden size={16} />
      </button>
    )
  }

  const remaining = Math.min(hitsPerPage ?? shown, nbHits - shown)

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-wrap items-center gap-4 rounded-3xl bg-card py-4 pl-5 pr-4 text-card-foreground"
      data-testid="product-pagination"
    >
      <div className="flex w-56 flex-col gap-2">
        <p className="text-sm text-muted-foreground">
          Showing {shown} of {nbHits}
        </p>
        <div className="h-1 overflow-hidden rounded-full bg-input">
          <div
            className="h-full bg-foreground transition-[width] duration-300 ease-emphasized"
            style={{ width: `${Math.min(100, (shown / nbHits) * 100)}%` }}
          />
        </div>
      </div>

      <div className="flex flex-1 justify-center">
        {!isLastPage && remaining > 0 && (
          <button
            type="button"
            onClick={onLoadMore}
            className={cn(
              "rounded-xl border border-foreground px-5 py-3 text-sm font-semibold transition-colors hover:bg-foreground hover:text-background",
              FOCUS
            )}
            data-testid="load-more"
          >
            Load {remaining} more
          </button>
        )}
      </div>

      {nbPages > 1 && (
        <div className="flex items-center gap-0.5">
          {arrow("previous")}
          {!pages.includes(0) && pageButton(0)}
          {!pages.includes(0) && !pages.includes(1) && gap("start")}
          {pages.map(pageButton)}
          {!pages.includes(nbPages - 1) &&
            !pages.includes(nbPages - 2) &&
            gap("end")}
          {!pages.includes(nbPages - 1) && pageButton(nbPages - 1)}
          {arrow("next")}
        </div>
      )}
    </nav>
  )
}

export default SearchPagination

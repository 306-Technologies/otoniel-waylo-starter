import { useStats } from "react-instantsearch"

import AppliedRefinements from "./applied-refinements"
import { useRefinementCount } from "./search-refinements"
import { ShowSelect, SortSelect } from "./sort-select"

/**
 * The results toolbar: product count, the applied filters, then how many to show and the
 * sort. The design's grid/list switch is left out until there is a list layout.
 */
const SearchToolbar = ({ currencyCode }: { currencyCode: string }) => {
  const { nbHits } = useStats()
  const filtered = useRefinementCount() > 0

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-3xl bg-card py-3 pl-5 pr-3 text-card-foreground">
      <p className="shrink-0 text-sm" data-testid="product-count">
        <span className="font-semibold">{nbHits}</span>{" "}
        <span className="text-muted-foreground">
          {nbHits === 1 ? "product" : "products"}
        </span>
      </p>
      {filtered && <span aria-hidden className="h-5 w-px bg-border" />}
      <AppliedRefinements currencyCode={currencyCode} />
      <div className="ml-auto flex items-center gap-2">
        <ShowSelect />
        <SortSelect currencyCode={currencyCode} />
      </div>
    </div>
  )
}

export default SearchToolbar

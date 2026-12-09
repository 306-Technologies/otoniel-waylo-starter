import { SearchIcon, SlidersHorizontalIcon } from "lucide-react"
import {
  useClearRefinements,
  useCurrentRefinements,
  useSearchBox,
} from "react-instantsearch"

import { useCatalogAccess } from "@/lib/context/catalog-access-context"

import AttributeValuesFacet from "./attribute-values-facet"
import AvailabilityFacet from "./availability-facet"
import CheckboxFacet from "./checkbox-facet"
import OptionValuesFacet from "./option-values-facet"
import PriceRangeFacet from "./price-range-facet"

/** How many values are applied, counting a price range once. */
export const useRefinementCount = () => {
  const { items } = useCurrentRefinements()
  return items.reduce(
    (count, item) =>
      count +
      (item.attribute.startsWith("min_price_") ? 1 : item.refinements.length),
    0
  )
}

const SearchInResults = () => {
  const { query, refine } = useSearchBox()
  return (
    <label className="flex items-center gap-2 rounded-xl bg-muted px-3 py-2.5 text-muted-foreground focus-within:shadow-focus">
      <SearchIcon aria-hidden size={15} className="shrink-0" />
      <input
        type="search"
        value={query}
        onChange={(event) => refine(event.currentTarget.value)}
        placeholder="Search in results"
        aria-label="Search in results"
        className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
        data-testid="search-in-results"
      />
    </label>
  )
}

/**
 * The filters card (Figma "Shop page · Workshop · All products"). Every field here is
 * declared `facetable()` on the product search index: `category`, `collection`,
 * `product_type`, `labels`, `metadata_brand`, `option_values` and `attribute_values` (one
 * group per filterable product attribute) as value facets,
 * `min_price_<currency>` as a stats facet, and `in_stock` and `on_sale_<currency>` as
 * booleans. The design's ships-within, minimum order, material, decoration and
 * certification groups have no indexed data yet, so they aren't shown.
 *
 * Nothing that protects data belongs here. The published-status and sales channel filters
 * are applied by the core `/store/search` route, where the client cannot drop them.
 */
const SearchRefinements = ({
  currencyCode,
  showCategories = true,
}: {
  currencyCode: string
  showCategories?: boolean
}) => {
  const { showPrices } = useCatalogAccess()
  const count = useRefinementCount()
  const { canRefine, refine: clearAll } = useClearRefinements()

  return (
    <aside
      aria-label="Filters"
      className="flex w-full shrink-0 flex-col gap-4 rounded-3xl bg-card p-5 text-card-foreground small:w-72"
    >
      <div className="flex items-center gap-2">
        <SlidersHorizontalIcon aria-hidden size={16} />
        <h2 className="text-base font-semibold">Filters</h2>
        {count > 0 && (
          <span className="rounded-full bg-foreground px-2 py-0.5 font-mono text-xs font-medium text-background">
            {count}
          </span>
        )}
        {canRefine && (
          <button
            type="button"
            onClick={clearAll}
            className="ml-auto rounded-sm text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:shadow-focus"
            data-testid="clear-refinements"
          >
            Clear all
          </button>
        )}
      </div>

      <SearchInResults />

      <div className="-mb-4">
        {showCategories && (
          <CheckboxFacet attribute="category" title="Category" defaultOpen />
        )}
        <AvailabilityFacet currencyCode={currencyCode} />
        {showPrices && <PriceRangeFacet currencyCode={currencyCode} />}
        <OptionValuesFacet />
        <AttributeValuesFacet />
        <CheckboxFacet attribute="metadata_brand" title="Brand" />
        <CheckboxFacet attribute="collection" title="Collection" />
        <CheckboxFacet attribute="product_type" title="Product type" />
        <CheckboxFacet attribute="labels" title="Labels" />
      </div>
    </aside>
  )
}

export default SearchRefinements

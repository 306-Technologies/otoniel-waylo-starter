import { useCatalogAccess } from "@/lib/context/catalog-access-context"
import ToolbarSelect from "@/modules/common/components/toolbar-select"
import { PRODUCT_INDEX_NAME, priceAttribute } from "@/lib/search-client"
import { useHitsPerPage, useSortBy } from "react-instantsearch"

export const HITS_PER_PAGE = [24, 48, 96]

// The design's "Best sellers", "Biggest volume discount" and "Fastest dispatch" need data the
// index doesn't hold yet; relevance stands in as the default.
export const getSortItems = (currencyCode: string, showPrices = true) => {
  const minPrice = priceAttribute("min_price", currencyCode)
  const byPrice = showPrices
    ? [
        {
          value: `${PRODUCT_INDEX_NAME}/sort/${minPrice}:asc`,
          label: "Price: low to high",
        },
        {
          value: `${PRODUCT_INDEX_NAME}/sort/${minPrice}:desc`,
          label: "Price: high to low",
        },
      ]
    : []

  return [
    { value: PRODUCT_INDEX_NAME, label: "Relevance" },
    { value: `${PRODUCT_INDEX_NAME}/sort/created_at:desc`, label: "Newest" },
    ...byPrice,
    { value: `${PRODUCT_INDEX_NAME}/sort/title:asc`, label: "Name A–Z" },
  ]
}

export const SortSelect = ({ currencyCode }: { currencyCode: string }) => {
  const { showPrices } = useCatalogAccess()
  const { currentRefinement, options, refine } = useSortBy({
    items: getSortItems(currencyCode, showPrices),
  })
  return (
    <ToolbarSelect
      label="Sort"
      value={currentRefinement}
      options={options}
      onChange={refine}
      testId="sort-by-container"
    />
  )
}

export const ShowSelect = () => {
  const { items, refine } = useHitsPerPage({
    items: HITS_PER_PAGE.map((value, index) => ({
      value,
      label: String(value),
      default: index === 0,
    })),
  })
  const current = items.find((item) => item.isRefined) ?? items[0]
  return (
    <ToolbarSelect
      label="Show"
      value={String(current?.value)}
      options={items.map((item) => ({
        value: String(item.value),
        label: item.label,
      }))}
      onChange={(value) => refine(Number(value))}
      testId="hits-per-page"
    />
  )
}

import { FilterableAttributesProvider } from "@/lib/context/filterable-attributes-context"
import AiSlot from "@/modules/ai-slots/ai-slot"
import {
  createCategorySearchClient,
  PRODUCT_INDEX_NAME,
  searchClient,
} from "@/lib/search-client"
import CategoryBreadcrumb from "@/modules/categories/category-breadcrumb"
import SearchRefinements from "@/modules/store/components/search/search-refinements"
import SearchResults from "@/modules/store/components/search/search-results"
import SearchToolbar from "@/modules/store/components/search/search-toolbar"
import StoreBreadcrumb from "@/modules/store/components/store-breadcrumb"
import type { FilterableAttribute } from "@/types/product-attribute"
import type { HttpTypes } from "@medusajs/types"
import type { SearchClient } from "instantsearch.js"
import { history } from "instantsearch.js/es/lib/routers"
import { useMemo, useState, type ReactNode } from "react"
import { InstantSearch } from "react-instantsearch"

type CategoryScope = {
  categories: HttpTypes.StoreProductCategory[]
  current: HttpTypes.StoreProductCategory
}

/** The category and every category below it, as the names the search index holds. */
const namesInTree = ({ categories, current }: CategoryScope) => {
  const names: string[] = []
  const visit = (id: string) => {
    const category = categories.find((c) => c.id === id)
    if (category) names.push(category.name)
    categories
      .filter((c) => c.parent_category_id === id)
      .forEach((child) => visit(child.id))
  }
  visit(current.id)
  return names
}

/**
 * InstantSearch with its filters kept in the URL, through a router of its own (the router
 * holds state, so each search gets a new one). By default InstantSearch also writes a "clean"
 * URL 400ms after it unmounts; with client-side navigation that lands on the next page and
 * pushes an extra entry over it, stripping its filters, breaking Back and Forward, and
 * sometimes fighting the app's router in a loop. Once the page is gone the app's router owns
 * the URL.
 */
const RoutedSearch = ({
  client,
  children,
}: {
  client: typeof searchClient
  children: ReactNode
}) => {
  const [routing] = useState(() => ({
    router: history({ cleanUrlOnDispose: false }),
  }))

  return (
    <InstantSearch
      indexName={PRODUCT_INDEX_NAME}
      searchClient={client as unknown as SearchClient}
      routing={routing}
      future={{ preserveSharedStateOnUnmount: true }}
    >
      {children}
    </InstantSearch>
  )
}

/**
 * The shop page (Figma "Shop page · Workshop · All products"): breadcrumb, then the filters
 * card beside the toolbar, product grid and pagination. Hits per page come from the toolbar's
 * "Show" control. With a `category`, the same page lists only that category and its
 * subcategories.
 */
const SearchStoreTemplate = ({
  region,
  category,
  attributes,
}: {
  region: HttpTypes.StoreRegion
  category?: CategoryScope
  /** Filterable product attributes, which label the attribute filter groups. */
  attributes: FilterableAttribute[]
}) => {
  const names = category ? namesInTree(category) : null
  const scopeKey = names?.join("\n") ?? ""
  const client = useMemo(
    () =>
      scopeKey
        ? createCategorySearchClient(scopeKey.split("\n"))
        : searchClient,
    [scopeKey]
  )
  const searchKey = category?.current.id ?? "all"

  return (
    <div className="flex flex-col gap-4" data-testid="category-container">
      {category ? (
        <CategoryBreadcrumb
          categories={category.categories}
          category={category.current}
        />
      ) : (
        <StoreBreadcrumb />
      )}

      <FilterableAttributesProvider value={attributes}>
        <RoutedSearch
          // A new category starts a new search, with none of the last one's filters.
          key={searchKey}
          client={client}
        >
          <div className="flex flex-col gap-4 small:flex-row small:items-start">
            <SearchRefinements
              currencyCode={region.currency_code}
              // A category without subcategories would offer only itself.
              showCategories={!names || names.length > 1}
            />
            <div className="flex min-w-0 flex-1 flex-col gap-4">
              <SearchToolbar currencyCode={region.currency_code} />
              <SearchResults region={region} />
              <AiSlot
                slot={
                  category
                    ? { placement: "category", category_id: category.current.id }
                    : { placement: "search", query: "" }
                }
              />
            </div>
          </div>
        </RoutedSearch>
      </FilterableAttributesProvider>
    </div>
  )
}

export default SearchStoreTemplate

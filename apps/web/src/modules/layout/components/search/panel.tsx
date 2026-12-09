import { cn } from "@waylo-commerce/ui/lib/utils"
import { addToCartEventBus } from "@/lib/data/cart-event-bus"
import { listCategories } from "@/lib/data/categories"
import { useLiveProducts } from "@/lib/hooks/use-live-products"
import useSearchSettled from "@/lib/hooks/use-search-settled"
import {
  getPricesForVariant,
  getProductPrice,
} from "@/lib/util/get-product-price"
import { fitQuantity, quantityRule } from "@/lib/util/order-quantity"
import { orderLimit } from "@/lib/util/product-stock"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import Spinner from "@/modules/common/icons/spinner"
import { useModifierKey } from "@/modules/layout/components/kbd"
import type { HttpTypes } from "@medusajs/types"
import { useNavigate, useParams } from "@tanstack/react-router"
import { ArrowRightIcon, ClockIcon, SearchIcon } from "lucide-react"
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type ReactNode,
} from "react"
import { useHits, useInstantSearch, useSearchBox } from "react-instantsearch"

import { PRODUCT_INDEX_NAME } from "@/lib/search-client"
import ResultRow, { type ProductHit, type ResultRowProps } from "./hit"
import {
  addRecentSearch,
  clearRecentSearches,
  useRecentSearches,
} from "./recent-searches"
import { SCOPES, type SearchScope } from "./scopes"
import { orderedAgo, useBuyAgain, type BuyAgainLine } from "./use-buy-again"

const DEBOUNCE_MS = 250
const MAX_CATEGORIES = 4
const ADDED_MS = 1500

const FOCUS = "outline-none focus-visible:shadow-focus"
const LABEL = "label-mono text-muted-foreground"

/** One thing the arrow keys can land on. */
type Option = {
  key: string
  open: () => void
  add?: () => void
}

/** A product row, before it's drawn. */
type Row = {
  key: string
  href: string
  title: string
  thumbnail: string | null
  product: HttpTypes.StoreProduct | undefined
  variant: HttpTypes.StoreProductVariant | undefined
  sku?: string | null
  note?: string
  defaultQuantity: number
}

const priceOf = (row: Row): ResultRowProps["price"] => {
  if (row.variant) {
    const price = getPricesForVariant(row.variant)
    return price ? { amount: price.calculated_price, from: false } : null
  }
  if (!row.product) return null
  const price = getProductPrice({ product: row.product }).cheapestPrice
  return price
    ? {
        amount: price.calculated_price,
        from: (row.product.variants?.length ?? 0) > 1,
      }
    : null
}

// The variant a query names: its exact SKU, else the only SKU containing it. A word that
// appears in every SKU ("chore") names none, so the row links to the product instead.
const matchingSku = (
  product: HttpTypes.StoreProduct | undefined,
  query: string
) => {
  if (!query || !product?.variants) return undefined
  const exact = product.variants.find(
    (variant) => variant.sku?.toLowerCase() === query
  )
  if (exact) return exact
  const partial = product.variants.filter((variant) =>
    variant.sku?.toLowerCase().includes(query)
  )
  return partial.length === 1 ? partial[0] : undefined
}

// The recent searches column shows from the `small` breakpoint (1024px). Below it the arrow
// keys skip recent searches, since they aren't on screen.
const WIDE = "(min-width: 1024px)"
const subscribeWide = (onChange: () => void) => {
  const query = window.matchMedia(WIDE)
  query.addEventListener("change", onChange)
  return () => query.removeEventListener("change", onChange)
}
const useShowsRecent = () =>
  useSyncExternalStore(
    subscribeWide,
    () => window.matchMedia(WIDE).matches,
    () => false
  )

/**
 * The search panel under the top bar (Figma "Search · Workshop"): scopes, recent searches and,
 * before typing, what the buyer ordered in the last 90 days; while typing, matching categories
 * and products with quantity and Add. Keyboard: arrows move, Enter opens, ⌘/Ctrl+Enter adds,
 * Tab cycles the scopes. Escape is handled by the search field.
 */
const SearchPanel = ({
  regionId,
  signedIn,
  canShop,
  closing,
  onClose,
  onClosed,
}: {
  regionId: string | undefined
  signedIn: boolean
  canShop: boolean
  /** Plays the exit animation; `onClosed` runs when it ends. */
  closing: boolean
  onClose: () => void
  onClosed: () => void
}) => {
  const timer = useRef<number | undefined>(undefined)
  const queryHook = useCallback(
    (nextQuery: string, search: (value: string) => void) => {
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => search(nextQuery), DEBOUNCE_MS)
    },
    []
  )
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const { query, refine } = useSearchBox({ queryHook })
  const { items } = useHits<ProductHit>()
  const { status, results } = useInstantSearch()
  const { isSettled } = useSearchSettled()

  const [inputValue, setInputValue] = useState(query)
  const [scope, setScope] = useState<SearchScope>("all")
  const [active, setActive] = useState(-1)
  const [quantities, setQuantities] = useState<Record<string, number>>({})
  const [added, setAdded] = useState<string | null>(null)
  const addedTimer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(addedTimer.current), [])

  const [categories, setCategories] = useState<
    HttpTypes.StoreProductCategory[]
  >([])
  useEffect(() => {
    let current = true
    listCategories()
      .then((list) => current && setCategories(list))
      .catch(() => undefined)
    return () => {
      current = false
    }
  }, [])

  const recent = useRecentSearches()
  const buyAgain = useBuyAgain(signedIn)
  const navigate = useNavigate()
  const { countryCode } = useParams({ strict: false })
  const modifier = useModifierKey()
  const listId = useId()
  const recentListId = `${listId}-recent`
  const showsRecent = useShowsRecent()

  const typed = inputValue.trim()
  const needle = query.trim().toLowerCase()
  // Hits belong to this query only once the results come back carrying it.
  const current = (results?.query ?? "").trim().toLowerCase() === needle
  const hits = needle && current ? items.filter((hit) => hit.handle) : []
  const scopedHits =
    scope === "skus"
      ? hits.filter((hit) =>
          hit.skus?.some((sku) => sku.toLowerCase().includes(needle))
        )
      : hits
  const total = results && !results.query ? results.nbHits : null

  const products = useLiveProducts(
    [
      ...scopedHits.map((hit) => hit.objectID),
      ...(buyAgain ?? []).map((line) => line.productId),
    ],
    regionId
  )

  const resultRows: Row[] = scopedHits.map((hit) => {
    const product = products.get(hit.objectID)
    const matched = matchingSku(product, needle)
    const variant =
      matched ??
      (product?.variants?.length === 1 ? product.variants[0] : undefined)
    return {
      key: `hit-${hit.objectID}-${variant?.id ?? ""}`,
      href: `/products/${hit.handle}`,
      title: hit.title ?? "",
      thumbnail: hit.thumbnail,
      product,
      variant,
      sku: variant?.sku ?? (hit.skus?.length === 1 ? hit.skus[0] : null),
      defaultQuantity: 1,
    }
  })

  const buyAgainRows: Row[] = (buyAgain ?? []).map((line: BuyAgainLine) => {
    const product = products.get(line.productId)
    return {
      key: `again-${line.variantId}`,
      href: line.handle ? `/products/${line.handle}` : "/store",
      title: line.title,
      thumbnail: line.thumbnail,
      product,
      variant: product?.variants?.find(({ id }) => id === line.variantId),
      note: `Last ordered ${orderedAgo(line.orderedAt)} · ${line.quantity} ${
        line.quantity === 1 ? "unit" : "units"
      }`,
      defaultQuantity: line.quantity,
    }
  })

  const matchingCategories =
    scope === "all" && typed.length > 1
      ? categories
          .filter((category) =>
            category.name.toLowerCase().includes(typed.toLowerCase())
          )
          .slice(0, MAX_CATEGORIES)
      : []

  const href = (path: string) => `/${countryCode}${path}`
  const storeHref = `/store?${encodeURIComponent(
    `${PRODUCT_INDEX_NAME}[query]`
  )}=${encodeURIComponent(typed)}`

  // A query that is a variant's exact SKU is remembered as a SKU search.
  const remember = () => {
    if (!typed) return
    const isSku = resultRows.some(
      (row) => row.variant?.sku?.toLowerCase() === typed.toLowerCase()
    )
    addRecentSearch({ query: typed, scope: isSku ? "skus" : scope })
  }

  // Leaving for a page: keep the search, close the panel (the same path doesn't close it).
  const leave = () => {
    remember()
    onClose()
  }

  const open = (path: string) => {
    leave()
    navigate({ href: href(path) })
  }

  const add = (row: Row) => {
    if (!row.product || !row.variant || !regionId) return
    const quantity = fitQuantity(
      quantityRule(row.variant),
      quantities[row.key] ?? row.defaultQuantity,
      orderLimit(row.variant)
    )
    if (quantity === 0) return
    addToCartEventBus.emitCartAdd({
      lineItems: [
        {
          productVariant: { ...row.variant, product: row.product },
          quantity,
        },
      ],
      regionId,
    })
    remember()
    setAdded(row.key)
    window.clearTimeout(addedTimer.current)
    addedTimer.current = window.setTimeout(() => setAdded(null), ADDED_MS)
  }

  const runSearch = (value: string, nextScope: SearchScope = scope) => {
    setInputValue(value)
    setScope(nextScope)
    setActive(-1)
    refine(value)
  }

  const rows = typed ? resultRows : buyAgainRows
  const options: Option[] = [
    ...(typed
      ? matchingCategories.map((category) => ({
          key: `category-${category.id}`,
          open: () => open(`/categories/${category.handle}`),
        }))
      : (showsRecent ? recent : []).map((search) => ({
          key: `recent-${search.query}`,
          open: () => runSearch(search.query, search.scope),
        }))),
    ...rows.map((row) => ({
      key: row.key,
      open: () => open(row.href),
      add: canShop ? () => add(row) : undefined,
    })),
  ]
  const activeKey = options[active]?.key
  const optionId = (key: string) => `${listId}-${key}`
  const indexOf = (key: string) => options.findIndex((o) => o.key === key)

  const move = (step: number) => {
    if (!options.length) return
    const next = (active + step + options.length) % options.length
    setActive(next)
    document
      .getElementById(optionId(options[next].key))
      ?.scrollIntoView({ block: "nearest" })
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const scopeIndex = SCOPES.findIndex(({ value }) => value === scope)
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault()
        move(1)
        break
      case "ArrowUp":
        event.preventDefault()
        move(-1)
        break
      case "Enter": {
        event.preventDefault()
        const option = options[active]
        if (event.metaKey || event.ctrlKey) {
          option?.add?.()
        } else if (option) {
          option.open()
        } else if (typed) {
          open(storeHref)
        }
        break
      }
      case "Tab": {
        // Tab cycles the scopes and keeps focus in the field; Escape closes the panel.
        event.preventDefault()
        const step = event.shiftKey ? -1 : 1
        setScope(
          SCOPES[(scopeIndex + step + SCOPES.length) % SCOPES.length].value
        )
        setActive(-1)
        break
      }
    }
  }

  const renderRow = (row: Row) => {
    const max = row.variant ? orderLimit(row.variant) : 0
    const rule = quantityRule(row.variant)
    const smallest = fitQuantity(rule, 1, max)
    return (
      <ResultRow
        key={row.key}
        id={optionId(row.key)}
        active={activeKey === row.key}
        href={row.href}
        title={row.title}
        thumbnail={row.thumbnail}
        sku={row.sku ?? row.variant?.sku}
        variantTitle={
          row.variant && (row.product?.variants?.length ?? 0) > 1
            ? row.variant.title
            : null
        }
        note={row.note}
        price={priceOf(row)}
        order={
          canShop && row.variant && row.product && smallest > 0
            ? {
                quantity: Math.min(
                  max,
                  quantities[row.key] ??
                    (fitQuantity(rule, row.defaultQuantity, max) || smallest)
                ),
                max,
                rule,
                added: added === row.key,
                onQuantity: (quantity) =>
                  setQuantities((previous) => ({
                    ...previous,
                    [row.key]: quantity,
                  })),
                onAdd: () => add(row),
              }
            : undefined
        }
        onOpen={leave}
        onHover={() => setActive(indexOf(row.key))}
      />
    )
  }

  const searching = typed !== query.trim() || !isSettled || !current

  const renderResults = (): ReactNode => {
    if (status === "error") {
      return (
        <p className="p-4 text-sm text-destructive" data-testid="search-error">
          Couldn&apos;t search products. Try again in a moment.
        </p>
      )
    }
    if (!resultRows.length && searching) {
      return (
        <div
          className="flex justify-center p-6 text-muted-foreground"
          data-testid="search-loading"
        >
          <Spinner />
        </div>
      )
    }
    return (
      <>
        {matchingCategories.length > 0 && (
          <section className="flex flex-col gap-2 px-2.5 pb-3">
            <h3 className={LABEL}>Categories</h3>
            <ul className="flex flex-wrap gap-1.5">
              {matchingCategories.map((category) => {
                const key = `category-${category.id}`
                return (
                  <li
                    key={key}
                    id={optionId(key)}
                    role="option"
                    aria-selected={activeKey === key}
                  >
                    <LocalizedClientLink
                      href={`/categories/${category.handle}`}
                      onClick={leave}
                      onMouseMove={() => setActive(indexOf(key))}
                      tabIndex={-1}
                      className={cn(
                        "inline-flex rounded-lg border border-border px-2.5 py-1.5 text-ui font-medium hover:bg-muted",
                        activeKey === key && "bg-muted"
                      )}
                    >
                      {category.name}
                    </LocalizedClientLink>
                  </li>
                )
              })}
            </ul>
          </section>
        )}
        {resultRows.length ? (
          <>
            <div className="flex items-center justify-between px-2.5 pb-1">
              <h3 className={LABEL}>
                {scope === "skus" ? "Matching SKUs" : "Products"}
              </h3>
              <LocalizedClientLink
                href={storeHref}
                onClick={leave}
                className={cn(
                  "group inline-flex items-center gap-1.5 rounded text-ui font-semibold",
                  FOCUS
                )}
              >
                {results?.nbHits
                  ? `All ${results.nbHits} ${
                      results.nbHits === 1 ? "result" : "results"
                    }`
                  : "All results"}
                <ArrowRightIcon aria-hidden size={13} />
              </LocalizedClientLink>
            </div>
            <ul className="flex flex-col" data-testid="search-results">
              {resultRows.map(renderRow)}
            </ul>
          </>
        ) : (
          <p
            className="p-4 text-sm text-muted-foreground"
            data-testid="search-no-results"
          >
            {scope === "skus"
              ? `No SKUs match “${typed}”.`
              : `No products found for “${typed}”.`}
          </p>
        )}
      </>
    )
  }

  const renderIdle = (): ReactNode => {
    if (!signedIn) {
      return (
        <p
          className="p-4 text-sm text-muted-foreground"
          data-testid="search-idle"
        >
          Search by product name, SKU or category.{" "}
          <LocalizedClientLink
            href="/account"
            className="font-semibold text-foreground hover:underline"
          >
            Sign in
          </LocalizedClientLink>{" "}
          to reorder what you bought recently.
        </p>
      )
    }
    if (buyAgain === null) {
      return (
        <div className="flex justify-center p-6 text-muted-foreground">
          <Spinner />
        </div>
      )
    }
    return (
      <>
        <div className="flex items-center justify-between px-2.5 pb-1">
          <h3 className={LABEL}>Buy again · last 90 days</h3>
          <LocalizedClientLink
            href="/account/orders"
            onClick={onClose}
            className={cn(
              "inline-flex items-center gap-1.5 rounded text-ui font-semibold",
              FOCUS
            )}
          >
            Order history
            <ArrowRightIcon aria-hidden size={13} />
          </LocalizedClientLink>
        </div>
        {buyAgainRows.length ? (
          <ul className="flex flex-col">{buyAgainRows.map(renderRow)}</ul>
        ) : (
          <p className="p-2.5 text-sm text-muted-foreground">
            Nothing ordered in the last 90 days.
          </p>
        )}
      </>
    )
  }

  return (
    <>
      <div
        className="flex h-10 w-full items-center gap-2.5 rounded-[calc(var(--radius)*2.5)] bg-card pl-3.5 pr-2 ring-2 ring-foreground animate-in fade-in-0 duration-150 motion-reduce:animate-none"
        // The top bar's search field, now live.
      >
        <SearchIcon aria-hidden size={16} className="shrink-0" />
        <input
          type="text"
          role="combobox"
          aria-expanded
          aria-controls={`${listId} ${recentListId}`}
          aria-activedescendant={activeKey ? optionId(activeKey) : undefined}
          aria-label="Search products, SKUs or categories"
          value={inputValue}
          onChange={(event) => {
            setInputValue(event.target.value)
            setActive(-1)
            refine(event.target.value)
          }}
          onKeyDown={onKeyDown}
          placeholder={
            total
              ? `Search ${total.toLocaleString()} products, SKUs or categories…`
              : "Search products, SKUs or categories…"
          }
          autoFocus
          className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
          data-testid="search-input"
        />
        <kbd className="shrink-0 rounded-md border border-border px-1.5 py-0.5 font-mono text-2xs text-muted-foreground">
          esc
        </kbd>
      </div>

      <div
        className={cn(
          "absolute inset-x-0 top-full flex max-h-search-panel flex-col overflow-hidden rounded-b-[calc(var(--radius)*4.5)] border-t border-border bg-card text-card-foreground shadow-panel",
          closing
            ? "pointer-events-none animate-search-close"
            : "animate-search-open",
          "motion-reduce:animate-none"
        )}
        // Only the panel's own exit animation ends the close, not its children's.
        onAnimationEnd={(event) => {
          if (closing && event.target === event.currentTarget) onClosed()
        }}
        data-testid="search-panel"
      >
        <div
          role="tablist"
          aria-label="Search in"
          className="flex shrink-0 gap-1.5 px-4 py-2.5 animate-search-content motion-reduce:animate-none"
        >
          {SCOPES.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={scope === value}
              tabIndex={-1}
              onClick={() => {
                setScope(value)
                setActive(-1)
              }}
              className={cn(
                "rounded-lg px-2.5 py-1.5 text-ui font-medium transition-colors",
                scope === value
                  ? "bg-foreground text-background"
                  : "border border-border hover:bg-muted",
                FOCUS
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex min-h-0 flex-1 border-t border-border animate-search-content motion-reduce:animate-none">
          <aside className="hidden w-72 shrink-0 flex-col gap-2 overflow-y-auto border-r border-border p-4 small:flex">
            <div className="flex items-center justify-between">
              <h3 className={LABEL}>Recent searches</h3>
              {recent.length > 0 && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={clearRecentSearches}
                  className="rounded text-ui font-semibold hover:underline"
                >
                  Clear
                </button>
              )}
            </div>
            {recent.length ? (
              <ul
                id={recentListId}
                role="listbox"
                aria-label="Recent searches"
                className="flex flex-col"
              >
                {recent.map((search) => {
                  const key = `recent-${search.query}`
                  return (
                    <li
                      key={key}
                      id={optionId(key)}
                      role="option"
                      aria-selected={activeKey === key}
                    >
                      <button
                        type="button"
                        tabIndex={-1}
                        onClick={() => runSearch(search.query, search.scope)}
                        onMouseMove={() => !typed && setActive(indexOf(key))}
                        className={cn(
                          "flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left text-sm hover:bg-muted",
                          activeKey === key && "bg-muted"
                        )}
                      >
                        <ClockIcon
                          aria-hidden
                          size={15}
                          className="shrink-0 text-muted-foreground"
                        />
                        <span
                          className={cn(
                            "min-w-0 flex-1 truncate",
                            search.scope === "skus" && "font-mono"
                          )}
                        >
                          {search.query}
                        </span>
                        {search.scope === "skus" && (
                          <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-2xs uppercase text-muted-foreground">
                            SKU
                          </span>
                        )}
                      </button>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="px-2 py-2 text-sm text-muted-foreground">
                Your searches will show here.
              </p>
            )}
          </aside>

          <div
            id={listId}
            role="listbox"
            aria-label="Search results"
            className="min-w-0 flex-1 overflow-y-auto p-3"
          >
            {typed ? renderResults() : renderIdle()}
          </div>
        </div>

        <div className="hidden shrink-0 items-center gap-5 border-t border-border bg-muted/50 px-4 py-2.5 text-xs text-muted-foreground small:flex">
          {[
            ["↑↓", "Navigate"],
            ["enter", "Open"],
            [`${modifier} enter`, "Add to cart"],
            ["tab", "Switch scope"],
            ["esc", "Close"],
          ].map(([keys, label]) => (
            <span key={label} className="flex items-center gap-1.5">
              <kbd className="rounded-md border border-border bg-card px-1.5 py-0.5 font-mono text-2xs">
                {keys}
              </kbd>
              {label}
            </span>
          ))}
        </div>
      </div>
    </>
  )
}

export default SearchPanel

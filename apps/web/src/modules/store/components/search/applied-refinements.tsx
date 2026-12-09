import { XIcon } from "lucide-react"
import { useFilterableAttributes } from "@/lib/context/filterable-attributes-context"
import { indexedCurrency, priceAttribute } from "@/lib/search-client"
import {
  ATTRIBUTE_VALUES_ATTRIBUTE,
  facetValueLabel,
  splitAttributeValue,
} from "@/lib/util/product-attributes"
import type { FilterableAttribute } from "@/types/product-attribute"
import { convertToLocale } from "@/lib/util/money"
import type { CurrentRefinementsConnectorParamsItem } from "instantsearch.js/es/connectors/current-refinements/connectCurrentRefinements"
import { useClearRefinements, useCurrentRefinements } from "react-instantsearch"

const OPTION_VALUES_ATTRIBUTE = "option_values"

const chipClassName =
  "flex shrink-0 items-center gap-1.5 rounded-full bg-muted py-1.5 pl-3 pr-2.5 text-sm font-medium text-foreground outline-none transition-colors hover:bg-input focus-visible:shadow-focus"

const priceLabelFor = (
  item: CurrentRefinementsConnectorParamsItem | undefined,
  currencyCode: string,
) => {
  if (!item) {
    return undefined
  }

  const format = (amount: number) =>
    convertToLocale({
      amount,
      currency_code: indexedCurrency(currencyCode),
    })

  const min = item.refinements.find((r) => r.operator === ">=")?.value
  const max = item.refinements.find((r) => r.operator === "<=")?.value

  if (typeof min === "number" && typeof max === "number") {
    return `Price ${format(min)} - ${format(max)}`
  }

  if (typeof max === "number") {
    return `Price up to ${format(max)}`
  }

  if (typeof min === "number") {
    return `Price from ${format(min)}`
  }

  return undefined
}

/**
 * The price chip clears both edges at once. Removing them one refinement at a
 * time would run a search per edge and leave a half-applied range on screen in
 * between.
 */
const PriceChip = ({
  label,
  attribute,
}: {
  label: string
  attribute: string
}) => {
  const { refine } = useClearRefinements({
    includedAttributes: [attribute],
  })

  return (
    <button
      type="button"
      onClick={refine}
      className={chipClassName}
      data-testid={`remove-refinement-${attribute}`}
    >
      {label}
      <XIcon aria-hidden size={13} />
    </button>
  )
}

/**
 * Label for one value refinement. Option values arrive as `"Size:S"`, attribute
 * values as `"<handle>:<value>"`, and the on/off facet's own value reads as `"true"`.
 */
const toLabel = (
  attribute: string,
  label: string,
  attributes: FilterableAttribute[]
) => {
  if (attribute === ATTRIBUTE_VALUES_ATTRIBUTE) {
    const parsed = splitAttributeValue(label)
    const match = attributes.find((entry) => entry.handle === parsed?.handle)
    return parsed && match
      ? `${match.label}: ${facetValueLabel(match, parsed.value)}`
      : label
  }

  if (attribute === OPTION_VALUES_ATTRIBUTE) {
    const separatorIndex = label.indexOf(":")
    return separatorIndex > 0 ? label.slice(separatorIndex + 1) : label
  }

  if (attribute.startsWith("on_sale_")) {
    return "On sale"
  }

  if (attribute === "in_stock") {
    return "In stock"
  }

  return label
}

/**
 * The applied filters as chips, each removable on its own, plus a control that clears them
 * all. Both read from the same refinement state the facets write to, so removing one here
 * re-runs the search rather than hiding hits.
 */
const AppliedRefinements = ({ currencyCode }: { currencyCode: string }) => {
  const { items } = useCurrentRefinements()
  const { canRefine, refine: clearAll } = useClearRefinements()
  const attributes = useFilterableAttributes()

  const priceAttributeName = priceAttribute("min_price", currencyCode)
  const priceItem = items.find((item) => item.attribute === priceAttributeName)
  const priceLabel = priceLabelFor(priceItem, currencyCode)

  if (!canRefine) {
    return null
  }

  return (
    <div
      className="flex flex-wrap items-center gap-2"
      data-testid="applied-refinements"
    >
      {priceLabel && (
        <PriceChip label={priceLabel} attribute={priceAttributeName} />
      )}

      {items
        .filter((item) => item.attribute !== priceAttributeName)
        .flatMap((item) =>
          item.refinements.map((refinement) => (
            <button
              key={`${item.attribute}-${refinement.label}`}
              type="button"
              onClick={() => item.refine(refinement)}
              className={chipClassName}
              data-testid={`remove-refinement-${item.attribute}`}
            >
              {toLabel(item.attribute, refinement.label, attributes)}
              <XIcon aria-hidden size={13} />
            </button>
          )),
        )}

      <button
        type="button"
        onClick={clearAll}
        className="rounded-sm text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:shadow-focus"
        data-testid="clear-refinements-toolbar"
      >
        Clear all
      </button>
    </div>
  )
}

export default AppliedRefinements

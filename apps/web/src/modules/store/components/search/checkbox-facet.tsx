import { Checkbox } from "@waylo-commerce/ui/components/checkbox"
import { useId } from "react"
import { useRefinementList } from "react-instantsearch"

import FacetSection, { FacetEmpty } from "./facet-section"

type CheckboxFacetProps = {
  attribute: string
  title: string
  defaultOpen?: boolean
  limit?: number
  showMoreLimit?: number
}

/** A value facet as checkbox rows: label, then the count in mono on the right. */
const CheckboxFacet = ({
  attribute,
  title,
  defaultOpen,
  limit = 5,
  showMoreLimit = 30,
}: CheckboxFacetProps) => {
  const id = useId()
  const { items, refine, canToggleShowMore, isShowingMore, toggleShowMore } =
    useRefinementList({
      attribute,
      limit,
      showMore: true,
      showMoreLimit,
      sortBy: ["count:desc", "name:asc"],
    })

  return (
    <FacetSection value={attribute} title={title} defaultOpen={defaultOpen}>
      {items.length === 0 ? (
        <FacetEmpty>No values for the current results.</FacetEmpty>
      ) : (
        <>
          {items.map((item, index) => (
            <div key={item.value} className="flex items-center gap-2.5">
              <Checkbox
                id={`${id}-${index}`}
                checked={item.isRefined}
                onCheckedChange={() => refine(item.value)}
                data-testid={`facet-${attribute}-${item.value}`}
              />
              <label
                htmlFor={`${id}-${index}`}
                className="min-w-0 flex-1 cursor-pointer truncate text-sm"
              >
                {item.label}
              </label>
              <span className="font-mono text-xs font-medium tabular-nums text-muted-foreground">
                {item.count}
              </span>
            </div>
          ))}

          {canToggleShowMore && (
            <button
              type="button"
              onClick={toggleShowMore}
              className="self-start rounded-sm text-sm font-medium text-accent-foreground outline-none hover:underline focus-visible:shadow-focus"
            >
              {isShowingMore ? "Show less" : "Show more"}
            </button>
          )}
        </>
      )}
    </FacetSection>
  )
}

export default CheckboxFacet

import { Checkbox } from "@waylo-commerce/ui/components/checkbox"
import { useId, useMemo } from "react"
import { useRefinementList } from "react-instantsearch"

import { useFilterableAttributes } from "@/lib/context/filterable-attributes-context"
import {
  ATTRIBUTE_VALUES_ATTRIBUTE,
  compareFacetValues,
  facetValueLabel,
  splitAttributeValue,
} from "@/lib/util/product-attributes"
import type { FilterableAttribute } from "@/types/product-attribute"

import FacetSection from "./facet-section"

const ATTRIBUTE_VALUES_LIMIT = 500

type AttributeValue = {
  value: string
  label: string
  count: number
  isRefined: boolean
}

type AttributeGroup = {
  handle: string
  attribute: FilterableAttribute
  values: AttributeValue[]
}

export const attributeSectionValue = (handle: string) => `attribute:${handle}`

const ValueRows = ({
  values,
  refine,
}: {
  values: AttributeValue[]
  refine: (value: string) => void
}) => {
  const id = useId()
  return (
    <>
      {values.map((item, index) => (
        <div key={item.value} className="flex items-center gap-2.5">
          <Checkbox
            id={`${id}-${index}`}
            checked={item.isRefined}
            onCheckedChange={() => refine(item.value)}
            data-testid={`facet-attribute-${item.value}`}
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
    </>
  )
}

/**
 * One filter group per filterable product attribute, in the merchant's order. Values arrive
 * as `"<handle>:<value>"` from the index; a handle the store doesn't list as filterable (an
 * attribute turned off since the product was indexed) is left out.
 */
const AttributeValuesFacet = () => {
  const attributes = useFilterableAttributes()
  const { items, refine } = useRefinementList({
    attribute: ATTRIBUTE_VALUES_ATTRIBUTE,
    limit: ATTRIBUTE_VALUES_LIMIT,
  })

  const groups = useMemo(() => {
    const byHandle = new Map(
      attributes.map((attribute) => [attribute.handle, attribute])
    )
    const groupsByHandle = new Map<string, AttributeGroup>()

    for (const item of items) {
      const parsed = splitAttributeValue(item.value)
      const attribute = parsed && byHandle.get(parsed.handle)

      if (!parsed || !attribute) {
        continue
      }

      const group = groupsByHandle.get(parsed.handle) ?? {
        handle: parsed.handle,
        attribute,
        values: [],
      }

      group.values.push({
        value: item.value,
        label: facetValueLabel(attribute, parsed.value),
        count: item.count,
        isRefined: item.isRefined,
      })
      groupsByHandle.set(parsed.handle, group)
    }

    return attributes.flatMap((attribute) => {
      const group = groupsByHandle.get(attribute.handle)
      if (!group) {
        return []
      }
      const prefix = `${attribute.handle}:`
      group.values.sort((a, b) =>
        compareFacetValues(
          attribute,
          a.value.slice(prefix.length),
          b.value.slice(prefix.length)
        )
      )
      return [group]
    })
  }, [attributes, items])

  return (
    <>
      {groups.map((group) => (
        <FacetSection
          key={group.handle}
          value={attributeSectionValue(group.handle)}
          title={group.attribute.label}
        >
          <ValueRows values={group.values} refine={refine} />
        </FacetSection>
      ))}
    </>
  )
}

export default AttributeValuesFacet

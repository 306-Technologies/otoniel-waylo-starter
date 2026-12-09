import { Switch } from "@waylo-commerce/ui/components/switch"
import { useCatalogAccess } from "@/lib/context/catalog-access-context"
import { priceAttribute } from "@/lib/search-client"
import { useId } from "react"
import { useToggleRefinement } from "react-instantsearch"

import FacetSection from "./facet-section"

export const AVAILABILITY_SECTION = "availability"

const ToggleRow = ({
  attribute,
  label,
  testId,
}: {
  attribute: string
  label: string
  testId: string
}) => {
  const id = useId()
  const { value, refine } = useToggleRefinement({ attribute, on: true })

  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className="flex-1 cursor-pointer text-sm font-medium">
        {label}
      </label>
      <Switch
        id={id}
        checked={value.isRefined}
        onCheckedChange={() => refine(value)}
        data-testid={testId}
      />
    </div>
  )
}

/** In stock and on sale, as switches. The sale flag is per currency. */
const AvailabilityFacet = ({ currencyCode }: { currencyCode: string }) => {
  const { showPrices } = useCatalogAccess()
  return (
    <FacetSection value={AVAILABILITY_SECTION} title="Availability" defaultOpen>
      <ToggleRow
        attribute="in_stock"
        label="In stock only"
        testId="facet-in-stock"
      />
      {showPrices && (
        <ToggleRow
          attribute={priceAttribute("on_sale", currencyCode)}
          label="On sale only"
          testId="facet-on-sale"
        />
      )}
    </FacetSection>
  )
}

export default AvailabilityFacet

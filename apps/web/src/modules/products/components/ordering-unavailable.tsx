import { useCatalogAccess } from "@/lib/context/catalog-access-context"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"

const FOCUS = "outline-none focus-visible:shadow-focus"

/** In place of add to cart when the store's settings switch ordering off for this visitor. */
export default function OrderingUnavailable({
  className = "",
}: {
  className?: string
}) {
  const { showPrices } = useCatalogAccess()

  if (!showPrices) {
    return (
      <LocalizedClientLink
        href="/account"
        className={`text-sm font-semibold underline underline-offset-4 hover:no-underline ${FOCUS} ${className}`}
      >
        Sign in to see prices and order
      </LocalizedClientLink>
    )
  }

  return (
    <p className={`text-sm text-muted-foreground ${className}`}>
      Online ordering is not available. Contact us to order.
    </p>
  )
}

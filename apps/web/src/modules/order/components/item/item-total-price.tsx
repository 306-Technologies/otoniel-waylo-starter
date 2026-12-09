import { cn } from "@waylo-commerce/ui/lib/utils"
import { getPercentageDiff } from "@/lib/util/get-precentage-diff"
import { convertToLocale } from "@/lib/util/money"
import { HttpTypes } from "@medusajs/types"

type ItemTotalPriceProps = {
  item: HttpTypes.StoreCartLineItem | HttpTypes.StoreOrderLineItem
  currencyCode: string
}

const ItemTotalPrice = ({ item, currencyCode }: ItemTotalPriceProps) => {
  const originalPrice = item.original_total || item.total || 0
  const currentPrice = item.total || 0
  const hasReducedPrice = currentPrice < originalPrice

  return (
    <div className="flex flex-col gap-x-2 text-muted-foreground items-end">
      <div className="text-left">
        {hasReducedPrice && (
          <div>
            <p>
              <span className="line-through">
                {convertToLocale({
                  amount: originalPrice,
                  currency_code: currencyCode,
                })}
              </span>
            </p>

            <span className="text-accent-foreground">
              -{getPercentageDiff(originalPrice, currentPrice)}%
            </span>
          </div>
        )}
        <span
          className={cn("text-base-regular", {
            "text-accent-foreground": hasReducedPrice,
          })}
        >
          {convertToLocale({
            amount: currentPrice,
            currency_code: currencyCode,
          })}
        </span>
      </div>
    </div>
  )
}

export default ItemTotalPrice

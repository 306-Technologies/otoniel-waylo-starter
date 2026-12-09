import { cn } from "@waylo-commerce/ui/lib/utils"
import { HttpTypes } from "@medusajs/types"
type ItemUnitPriceProps = {
  item: HttpTypes.StoreOrderLineItem
  style?: "default" | "tight"
}

const ItemUnitPrice = ({ item, style = "default" }: ItemUnitPriceProps) => {
  const hasReducedPrice = !!item.compare_at_unit_price
  return (
    <div className="flex flex-col text-muted-foreground justify-center h-full">
      {hasReducedPrice && (
        <p>
          {style === "default" && (
            <span className="text-muted-foreground">Original: </span>
          )}
          <span
            className="line-through"
            data-testid="product-unit-original-price"
          >
            {item.compare_at_unit_price}
          </span>
        </p>
      )}
      <span
        className={cn("text-base-regular", {
          "text-accent-foreground": hasReducedPrice,
        })}
        data-testid="product-unit-price"
      >
        {item.unit_price}
      </span>
    </div>
  )
}

export default ItemUnitPrice

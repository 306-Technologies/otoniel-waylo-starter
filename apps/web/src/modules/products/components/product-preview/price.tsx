import { Text } from "@waylo-commerce/ui/components/text"
import { cn } from "@waylo-commerce/ui/lib/utils"
import { VariantPrice } from "@/lib/util/get-product-price"
// TODO: Price needs to access price list type
export default function PreviewPrice({ price }: { price: VariantPrice }) {
  if (!price) {
    return null
  }

  return (
    <>
      {price.price_type === "sale" && (
        <Text
          className="line-through text-muted-foreground"
          data-testid="original-price"
        >
          {price.original_price}
        </Text>
      )}

      <Text
        className={cn("font-display text-2xl leading-none text-foreground", {
          "text-accent-foreground": price.price_type === "sale",
        })}
        data-testid="price"
      >
        {price.calculated_price}
      </Text>
    </>
  )
}

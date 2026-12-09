import { Text } from "@waylo-commerce/ui/components/text"
import { HttpTypes } from "@medusajs/types"
type LineItemOptionsProps = {
  variant: HttpTypes.StoreProductVariant | undefined
  "data-testid"?: string
  "data-value"?: HttpTypes.StoreProductVariant
}

const LineItemOptions = ({
  variant,
  "data-testid": dataTestid,
  "data-value": dataValue,
}: LineItemOptionsProps) => {
  return (
    <Text
      data-testid={dataTestid}
      data-value={dataValue}
      className="inline-block text-xs text-muted-foreground w-full overflow-hidden text-ellipsis"
    >
      {variant?.title}
    </Text>
  )
}

export default LineItemOptions

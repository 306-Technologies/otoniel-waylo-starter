import { Badge } from "@waylo-commerce/ui/components/badge"
import { Card } from "@waylo-commerce/ui/components/card"
import { Text } from "@waylo-commerce/ui/components/text"
import { HttpTypes } from "@medusajs/types"
const AppliedPromotions = ({
  promotions,
}: {
  promotions: HttpTypes.StorePromotion[]
}) => {
  return (
    <Card className="flex gap-2 items-center py-3 flex-wrap">
      <Text>Promotions applied:</Text>
      {promotions?.map((promotion) => (
        <Badge
          key={promotion.id}
          color={promotion.is_automatic ? "green" : "blue"}
          className="font-mono text-[0.7rem] p-1 py-px h-fit"
        >
          {promotion.code}
        </Badge>
      ))}
    </Card>
  )
}

export default AppliedPromotions

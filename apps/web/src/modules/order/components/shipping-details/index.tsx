import { Heading } from "@waylo-commerce/ui/components/heading"
import { Text } from "@waylo-commerce/ui/components/text"
import { HttpTypes } from "@medusajs/types"
type ShippingDetailsProps = {
  order: HttpTypes.StoreOrder
}

const ShippingDetails = ({ order }: ShippingDetailsProps) => {
  // order.shipping_address = {
  //   first_name: "Riqwan",
  //   last_name: "Thamir",
  //   address_1: "11c heidestrasse",
  //   address_2: "Berlin - 10557",
  //   country_code: "DE",
  //   postal_code: "10557",
  //   city: "Berlin",
  //   company: "MedusaJS Aps",
  // }
  // order.billing_address = {
  //   first_name: "Riqwan",
  //   last_name: "Thamir",
  //   address_1: "11c heidestrasse",
  //   address_2: "Berlin - 10557",
  //   country_code: "DE",
  //   postal_code: "10557",
  //   city: "Berlin",
  // }
  // order.shipping_methods = [
  //   {
  //     name: "Webshiper",
  //     total: 1055,
  //   },
  // ]
  return (
    !!order.shipping_address && (
      <>
        <Heading level="h3" className="mb-2">
          Delivery Address
        </Heading>

        {!!order.shipping_address && (
          <div>
            <Text className="text-sm leading-relaxed text-muted-foreground capitalize">
              {order.shipping_address?.company}
            </Text>
            <Text className="text-sm leading-relaxed text-muted-foreground capitalize">
              {order.shipping_address?.first_name}{" "}
              {order.shipping_address?.last_name}
            </Text>
            <Text className="text-sm leading-relaxed text-muted-foreground capitalize">
              {order.shipping_address?.phone}
            </Text>
            <Text className="text-sm leading-relaxed text-muted-foreground">
              {order.shipping_address?.address_1}{" "}
              {order.shipping_address?.address_2}
            </Text>
            <Text className="text-sm leading-relaxed text-muted-foreground">
              {order.shipping_address?.postal_code},{" "}
              {order.shipping_address?.city},{" "}
              {order.shipping_address?.province},{" "}
              {order.shipping_address?.country_code?.toUpperCase()}
            </Text>
          </div>
        )}
      </>
    )
  )
}

export default ShippingDetails

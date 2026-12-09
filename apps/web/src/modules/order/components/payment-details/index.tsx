import { Card } from "@waylo-commerce/ui/components/card"
import { Heading } from "@waylo-commerce/ui/components/heading"
import { Text } from "@waylo-commerce/ui/components/text"
import { formatDateAndTime } from "@waylo-commerce/utils"

import { isStripeLike, paymentInfoMap } from "@/lib/constants"
import Divider from "@/modules/common/components/divider"
import { convertToLocale } from "@/lib/util/money"
import { HttpTypes } from "@medusajs/types"

type PaymentDetailsProps = {
  order: HttpTypes.StoreOrder
}

const PaymentDetails = ({ order }: PaymentDetailsProps) => {
  const payment = order.payment_collections?.[0].payments?.[0]

  return (
    <div>
      <Heading level="h2" className="flex flex-row text-3xl-regular my-6">
        Payment
      </Heading>
      <div>
        {payment && (
          <div className="flex items-start gap-x-1 w-full">
            <div className="flex flex-col w-1/3">
              <Text className="text-sm leading-relaxed font-medium text-foreground mb-1">
                Payment method
              </Text>
              <Text
                className="text-sm leading-relaxed text-muted-foreground"
                data-testid="payment-method"
              >
                {paymentInfoMap[payment.provider_id].title}
              </Text>
            </div>
            <div className="flex flex-col w-2/3">
              <Text className="text-sm leading-relaxed font-medium text-foreground mb-1">
                Payment details
              </Text>
              <div className="flex gap-2 text-sm leading-relaxed text-muted-foreground items-center">
                <Card className="flex items-center h-7 w-fit p-2 bg-muted">
                  {paymentInfoMap[payment.provider_id].icon}
                </Card>
                <Text data-testid="payment-amount">
                  {isStripeLike(payment.provider_id) && payment.data?.card_last4
                    ? `**** **** **** ${payment.data.card_last4}`
                    : `${convertToLocale({
                        amount: payment.amount,
                        currency_code: order.currency_code,
                      })} paid at ${
                        payment.created_at
                          ? formatDateAndTime(payment.created_at)
                          : "unavailable date"
                      }`}
                </Text>
              </div>
            </div>
          </div>
        )}
      </div>

      <Divider className="mt-8" />
    </div>
  )
}

export default PaymentDetails

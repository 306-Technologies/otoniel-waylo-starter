import { Card } from "@waylo-commerce/ui/components/card"
import { Heading } from "@waylo-commerce/ui/components/heading"
import { Text } from "@waylo-commerce/ui/components/text"
import { cn } from "@waylo-commerce/ui/lib/utils"
import { CircleCheckIcon } from "lucide-react"
import { setShippingMethod } from "@/lib/data/cart"
import { convertToLocale } from "@/lib/util/money"
import ErrorMessage from "@/modules/checkout/components/error-message"
import Button from "@/modules/common/components/button"
import Divider from "@/modules/common/components/divider"
import Radio from "@/modules/common/components/radio"
import { B2BCart } from "@/types"
import { getCartApprovalStatus } from "@/lib/util/get-cart-approval-status"
import {
  RadioGroup,
  RadioGroupItem,
} from "@waylo-commerce/ui/components/radio-group"
import { HttpTypes } from "@medusajs/types"
import { useLocation, useNavigate } from "@tanstack/react-router"
import { useSearchParams } from "@/lib/hooks/use-search-params"
import { useEffect, useState } from "react"

type ShippingProps = {
  cart: B2BCart
  availableShippingMethods: HttpTypes.StoreCartShippingOption[] | null
}

const Shipping: React.FC<ShippingProps> = ({
  cart,
  availableShippingMethods,
}) => {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const searchParams = useSearchParams()
  const navigate = useNavigate()
  const pathname = useLocation({ select: (location) => location.pathname })

  const isOpen = searchParams.get("step") === "delivery"

  const { isPendingApproval } = getCartApprovalStatus(cart)

  const selectedShippingMethod = availableShippingMethods?.find(
    (method) => method.id === cart.shipping_methods?.at(-1)?.shipping_option_id
  )

  const selectedMethodId = selectedShippingMethod?.id || ""

  const handleEdit = () => {
    navigate({ href: pathname + "?step=delivery", resetScroll: false })
  }

  const handleSubmit = () => {
    navigate({ href: pathname + "?step=contact-details", resetScroll: false })
  }

  const set = async (id: string) => {
    setIsLoading(true)
    await setShippingMethod({ cartId: cart.id, shippingMethodId: id })
      .catch((err) => {
        setError(err.message)
      })
      .finally(() => {
        setIsLoading(false)
      })
  }

  useEffect(() => {
    setError(null)
  }, [isOpen])

  return (
    <Card>
      <div className="flex flex-col gap-y-2">
        <div className="flex flex-row items-center justify-between w-full">
          <Heading
            level="h2"
            className={cn("font-display flex flex-row text-xl gap-x-2 items-center", {
              "opacity-50 pointer-events-none select-none":
                !isOpen && cart.shipping_methods?.length === 0,
            })}
          >
            Delivery Method
            {!isOpen && (cart.shipping_methods?.length ?? 0) > 0 && (
              <CircleCheckIcon size={16} />
            )}
          </Heading>
          {!isOpen &&
            cart?.shipping_address &&
            cart?.billing_address &&
            cart?.email &&
            !isPendingApproval && (
              <Text>
                <button
                  onClick={handleEdit}
                  className="text-accent-foreground hover:text-foreground"
                  data-testid="edit-delivery-button"
                >
                  Edit
                </button>
              </Text>
            )}
        </div>
        {(isOpen || (cart && (cart.shipping_methods?.length ?? 0) > 0)) && (
          <Divider />
        )}
      </div>
      {isOpen ? (
        <div data-testid="delivery-options-container">
          <div className="">
            <RadioGroup
              className="block"
              value={selectedMethodId ?? ""}
              onValueChange={set}
            >
              {availableShippingMethods?.map((option) => (
                <div key={option.id}>
                  <RadioGroupItem
                    value={option.id}
                    data-testid="delivery-option-radio"
                    className={cn(
                      "flex w-full items-center justify-between text-left text-small-regular cursor-pointer py-2",
                      {
                        "border-ring":
                          option.id === selectedShippingMethod?.id,
                      }
                    )}
                  >
                    <div className="flex items-center gap-x-4">
                      <Radio
                        checked={option.id === selectedShippingMethod?.id}
                      />
                      <span className="text-base-regular">{option.name}</span>
                    </div>
                    <span className="justify-self-end text-foreground">
                      {convertToLocale({
                        amount: option.amount!,
                        currency_code: cart?.currency_code,
                      })}
                    </span>
                  </RadioGroupItem>
                  <Divider />
                </div>
              ))}
            </RadioGroup>
          </div>
          <div className="flex flex-col gap-y-2 items-end">
            <ErrorMessage
              error={error}
              data-testid="delivery-option-error-message"
            />

            <Button
              size="large"
              className="mt-4"
              onClick={handleSubmit}
              isLoading={isLoading}
              disabled={!cart.shipping_methods?.[0]}
              data-testid="submit-delivery-option-button"
            >
              Next step
            </Button>
          </div>
        </div>
      ) : (
        cart.shipping_methods &&
        cart.shipping_methods?.length > 0 && (
          <div className="text-small-regular pt-2">
            <div className="flex flex-col w-full">
              <Text className="text-sm leading-relaxed text-muted-foreground">
                {selectedShippingMethod?.name}{" "}
                {convertToLocale({
                  amount: selectedShippingMethod?.amount!,
                  currency_code: cart?.currency_code,
                })}
              </Text>
            </div>
          </div>
        )
      )}
    </Card>
  )
}

export default Shipping

import { Card } from "@waylo-commerce/ui/components/card"
import { Heading } from "@waylo-commerce/ui/components/heading"
import { Text } from "@waylo-commerce/ui/components/text"
import { CircleCheckIcon } from "lucide-react"
import { setShippingAddress } from "@/lib/data/cart"
import ErrorMessage from "@/modules/checkout/components/error-message"
import ShippingAddressForm from "@/modules/checkout/components/shipping-address-form"
import { SubmitButton } from "@/modules/checkout/components/submit-button"
import Divider from "@/modules/common/components/divider"
import { B2BCart, B2BCustomer } from "@/types"
import { getCartApprovalStatus } from "@/lib/util/get-cart-approval-status"
import { useLocation, useNavigate } from "@tanstack/react-router"
import { useSearchParams } from "@/lib/hooks/use-search-params"
import { useCallback, useState } from "react"

const ShippingAddress = ({
  cart,
  customer,
}: {
  cart: B2BCart | null
  customer: B2BCustomer | null
}) => {
  const searchParams = useSearchParams()
  const navigate = useNavigate()
  const pathname = useLocation({ select: (location) => location.pathname })
  const [error, setError] = useState<string | null>(null)

  const isOpen = searchParams.get("step") === "shipping-address"

  const { isPendingApproval } = getCartApprovalStatus(cart)

  const createQueryString = useCallback(
    (name: string, value: string) => {
      const params = new URLSearchParams(searchParams)
      params.set(name, value)

      return params.toString()
    },
    [searchParams]
  )
  const handleEdit = () => {
    navigate({
      href: pathname + "?" + createQueryString("step", "shipping-address"),
      resetScroll: false,
    })
  }

  const handleSubmit = async (formData: FormData) => {
    await setShippingAddress(formData).catch((e) => {
      setError(e.message)
      return
    })

    navigate({ href: pathname + "?" + createQueryString("step", "billing-address"), resetScroll: false })
  }

  return (
    <Card>
      <div className="flex flex-col gap-y-2">
        <div className="flex flex-row items-center justify-between w-full">
          <Heading
            level="h2"
            className="font-display flex flex-row text-xl gap-x-2 items-center"
          >
            Shipping Address
            {!isOpen && cart?.shipping_address && <CircleCheckIcon size={16} />}
          </Heading>

          {!isOpen &&
            cart?.shipping_address &&
            !isPendingApproval && (
              <Text>
                <button
                  onClick={handleEdit}
                  className="text-accent-foreground hover:text-foreground"
                  data-testid="edit-address-button"
                >
                  Edit
                </button>
              </Text>
            )}
        </div>
        <Divider />
        {isOpen ? (
          <form action={handleSubmit}>
            <div className="pb-8">
              <ShippingAddressForm customer={customer} cart={cart} />
              <div className="flex flex-col gap-y-2 items-end">
                <SubmitButton
                  className="mt-6"
                  data-testid="submit-address-button"
                >
                  Next step
                </SubmitButton>
                <ErrorMessage
                  error={error}
                  data-testid="address-error-message"
                />
              </div>
            </div>
          </form>
        ) : (
          <div>
            <div className="text-small-regular">
              {cart && cart.shipping_address ? (
                <div className="flex items-start gap-x-8">
                  <div className="flex" data-testid="shipping-address-summary">
                    <Text className="text-sm leading-relaxed text-muted-foreground">
                      {cart.shipping_address.first_name}{" "}
                      {cart.shipping_address.last_name},{" "}
                      {cart.shipping_address.address_1},{" "}
                      {cart.shipping_address.postal_code},{" "}
                      {cart.shipping_address.city},{" "}
                      {cart.shipping_address.country_code?.toUpperCase()}
                    </Text>
                  </div>
                </div>
              ) : (
                <button
                  onClick={handleEdit}
                  className="text-accent-foreground hover:text-foreground"
                  data-testid="add-address-button"
                >
                  Add shipping address
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </Card>
  )
}

export default ShippingAddress

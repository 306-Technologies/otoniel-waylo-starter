import { Card } from "@waylo-commerce/ui/components/card"
import { Heading } from "@waylo-commerce/ui/components/heading"
import { Text } from "@waylo-commerce/ui/components/text"
import { cn } from "@waylo-commerce/ui/lib/utils"
import { CircleCheckIcon } from "lucide-react"
import { setContactDetails } from "@/lib/data/cart"
import Divider from "@/modules/common/components/divider"
import { B2BCart, B2BCustomer } from "@/types"
import { getCartApprovalStatus } from "@/lib/util/get-cart-approval-status"
import { useLocation, useNavigate } from "@tanstack/react-router"
import { useSearchParams } from "@/lib/hooks/use-search-params"
import { useActionState, useCallback } from "react"
import ContactDetailsForm from "../contact-details-form"
import ErrorMessage from "../error-message"
import { SubmitButton } from "../submit-button"

const ContactDetails = ({
  cart,
  customer,
}: {
  cart: B2BCart | null
  customer: B2BCustomer | null
}) => {
  const searchParams = useSearchParams()
  const navigate = useNavigate()
  const pathname = useLocation({ select: (location) => location.pathname })

  const createQueryString = useCallback(
    (name: string, value: string) => {
      const params = new URLSearchParams(searchParams)
      params.set(name, value)

      return params.toString()
    },
    [searchParams]
  )

  const [message, formAction] = useActionState(setContactDetails, null)

  if (!cart) return null

  const isOpen = searchParams.get("step") === "contact-details"
  const isCompleted =
    cart.shipping_address?.address_1 &&
    cart.shipping_methods &&
    cart.shipping_methods?.length > 0 &&
    cart.billing_address?.address_1 &&
    cart.email

  const { isPendingApproval, needsApproval } = getCartApprovalStatus(cart)
  const requiresApproval = needsApproval || isPendingApproval

  const handleEdit = () => {
    navigate({ href: pathname + "?" + createQueryString("step", "contact-details"), resetScroll: false })
  }

  const handleSubmit = (formData: FormData) => {
    formAction(formData)

    const step = requiresApproval ? "review" : "payment"

    navigate({ href: pathname + "?" + createQueryString("step", step), resetScroll: false })
  }

  return (
    <Card>
      <div className="flex flex-col gap-y-2">
        <div className="flex flex-row items-center justify-between w-full">
          <Heading
            level="h2"
            className={cn(
              "font-display flex flex-row text-xl gap-x-2 items-center",
              {
                "opacity-50 pointer-events-none select-none":
                  !isOpen && !isCompleted,
              }
            )}
          >
            Contact Details
            {!isOpen && isCompleted && <CircleCheckIcon size={16} />}
          </Heading>

          {!isOpen &&
            isCompleted &&
            !isPendingApproval && (
              <Text>
                <button
                  onClick={handleEdit}
                  className="text-accent-foreground hover:text-foreground"
                  data-testid="edit-contact-details-button"
                >
                  Edit
                </button>
              </Text>
            )}
        </div>
        {(isOpen || isCompleted) && <Divider />}
        {isOpen ? (
          <form action={handleSubmit}>
            <div className="pb-8">
              <ContactDetailsForm customer={customer} cart={cart} />
              <div className="flex flex-col gap-y-2 items-end">
                <SubmitButton
                  className="mt-6"
                  data-testid="submit-address-button"
                >
                  {requiresApproval ? "Review order" : "Next step"}
                </SubmitButton>
                <ErrorMessage
                  error={message}
                  data-testid="address-error-message"
                />
              </div>
            </div>
          </form>
        ) : (
          cart &&
          isCompleted && (
            <div className="text-small-regular">
              <div
                className="flex flex-col w-full gap-y-2"
                data-testid="contact-details-summary"
              >
                <Text className="text-sm leading-relaxed text-muted-foreground">
                  {cart.email}
                </Text>
                {cart.metadata?.notes ? (
                  <div>
                    <Divider />
                    <Text className="text-sm leading-relaxed text-muted-foreground pt-2">
                      Note: {cart.metadata?.notes as string}
                    </Text>
                  </div>
                ) : null}
              </div>
            </div>
          )
        )}
      </div>
    </Card>
  )
}

export default ContactDetails

import { toast } from "@waylo-commerce/ui/components/toaster"
import { cn } from "@waylo-commerce/ui/lib/utils"
import { setShippingMethod } from "@/lib/data/cart"
import { convertToLocale } from "@/lib/util/money"
import CheckoutSection, {
  OptionCard,
  RadioDot,
} from "@/modules/checkout/components/checkout-section"
import type { B2BCart } from "@/types"
import type { HttpTypes } from "@medusajs/types"
import { useState } from "react"

/** Shipping options as cards; picking one saves it (Figma "Section/Delivery method"). */
const DeliveryMethod = ({
  cart,
  options,
  locked,
}: {
  cart: B2BCart
  options: HttpTypes.StoreCartShippingOption[]
  locked: boolean
}) => {
  const [saving, setSaving] = useState<string | null>(null)
  const selectedId = cart.shipping_methods?.at(-1)?.shipping_option_id
  const hasAddress = !!cart.shipping_address?.address_1

  const select = async (id: string) => {
    setSaving(id)
    try {
      await setShippingMethod({ cartId: cart.id, shippingMethodId: id })
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Couldn't set delivery"
      )
    } finally {
      setSaving(null)
    }
  }

  return (
    <CheckoutSection
      step={3}
      title="Delivery method"
      disabled={!hasAddress}
      testId="delivery-method"
    >
      {options.length ? (
        <div
          role="radiogroup"
          aria-label="Delivery method"
          className="flex flex-col gap-3"
        >
          {options.map((option) => {
            const selected = option.id === selectedId
            const free = !option.amount
            return (
              <OptionCard
                key={option.id}
                selected={selected}
                disabled={locked || saving !== null}
                onSelect={() => select(option.id)}
                className="items-center gap-4 px-5"
                testId="delivery-option-radio"
              >
                <RadioDot checked={selected} />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="font-medium">{option.name}</span>
                  {saving === option.id && (
                    <span className="text-ui text-muted-foreground">
                      Saving…
                    </span>
                  )}
                </span>
                <span
                  className={cn(
                    "font-medium",
                    free ? "text-success" : "text-foreground"
                  )}
                >
                  {free
                    ? "Free"
                    : convertToLocale({
                        amount: option.amount ?? 0,
                        currency_code: cart.currency_code,
                      })}
                </span>
              </OptionCard>
            )
          })}
        </div>
      ) : (
        <p className="text-ui text-muted-foreground">
          {hasAddress
            ? "There's no delivery to this address. Pick another one."
            : "Pick a delivery address first."}
        </p>
      )}
    </CheckoutSection>
  )
}

export default DeliveryMethod

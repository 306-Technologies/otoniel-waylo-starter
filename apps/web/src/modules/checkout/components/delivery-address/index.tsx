import { StatusBadge } from "@waylo-commerce/ui/components/badge"
import { toast } from "@waylo-commerce/ui/components/toaster"
import { updateCart } from "@/lib/data/cart"
import AddAddress from "@/modules/account/components/address-card/add-address"
import CheckoutSection, {
  LINK,
  OptionCard,
  RadioDot,
} from "@/modules/checkout/components/checkout-section"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import type { B2BCart, B2BCustomer } from "@/types"
import { useState } from "react"

// Fields shared by saved (customer) and cart addresses; either may leave them empty.
type Address = {
  [K in
    | "first_name"
    | "last_name"
    | "company"
    | "address_1"
    | "address_2"
    | "city"
    | "postal_code"
    | "province"
    | "country_code"
    | "phone"]?: string | null
}

const toCartAddress = (address: Address) => ({
  first_name: address.first_name ?? "",
  last_name: address.last_name ?? "",
  company: address.company ?? "",
  address_1: address.address_1 ?? "",
  address_2: address.address_2 ?? "",
  city: address.city ?? "",
  postal_code: address.postal_code ?? "",
  province: address.province ?? "",
  country_code: address.country_code ?? "",
  phone: address.phone ?? "",
})

const sameAddress = (a: Address | null | undefined, b: Address) =>
  !!a &&
  a.address_1 === b.address_1 &&
  a.postal_code === b.postal_code &&
  a.city === b.city &&
  a.country_code === b.country_code

/** Figma "Address option": street, postal code and city with the country, then the extra line. */
const AddressLines = ({
  address,
  countryName,
}: {
  address: Address
  countryName?: string
}) => (
  <span className="flex flex-col text-ui leading-relaxed text-muted-foreground">
    <span>{address.address_1}</span>
    <span>
      {[address.postal_code, address.city].filter(Boolean).join(" ")}
      {(countryName || address.country_code) &&
        `, ${countryName || address.country_code?.toUpperCase()}`}
    </span>
    {address.address_2 && <span>{address.address_2}</span>}
  </span>
)

/** "Site 12 · Leeds": the address name (or the person) and the city. */
const addressTitle = (address: Address & { address_name?: string | null }) =>
  [
    address.address_name ||
      [address.first_name, address.last_name].filter(Boolean).join(" "),
    address.city,
  ]
    .filter(Boolean)
    .join(" · ")

/**
 * Picks one of the company's saved addresses for delivery (Figma "Section/Delivery address").
 * The same address is used for billing; the invoice goes to the company.
 */
const DeliveryAddress = ({
  cart,
  customer,
  locked,
}: {
  cart: B2BCart
  customer: B2BCustomer
  locked: boolean
}) => {
  const [saving, setSaving] = useState<string | null>(null)
  const regionCountries = cart.region?.countries?.map((c) => c.iso_2) ?? []
  const countryName = (code?: string | null) =>
    cart.region?.countries?.find((c) => c.iso_2 === code)?.display_name ??
    undefined
  const current = cart.shipping_address
  const savedMatch = customer.addresses.some((a) => sameAddress(current, a))

  const select = async (id: string, address: Address) => {
    setSaving(id)
    try {
      const cartAddress = toCartAddress(address)
      await updateCart({
        shipping_address: cartAddress,
        billing_address: cartAddress,
        email: cart.email || customer.email,
      })
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Couldn't set the address"
      )
    } finally {
      setSaving(null)
    }
  }

  return (
    <CheckoutSection
      step={2}
      title="Delivery address"
      testId="delivery-address"
      action={
        <LocalizedClientLink href="/account/addresses" className={LINK}>
          Manage addresses
        </LocalizedClientLink>
      }
    >
      <div
        role="radiogroup"
        aria-label="Delivery address"
        className="grid gap-3 xsmall:grid-cols-2"
      >
        {current?.address_1 && !savedMatch && (
          <OptionCard selected onSelect={() => undefined} disabled={locked}>
            <span className="flex flex-col gap-2">
              <span className="flex items-center gap-2.5 text-sm font-semibold">
                <RadioDot checked />
                {addressTitle(current)}
              </span>
              <AddressLines
                address={current}
                countryName={countryName(current.country_code)}
              />
            </span>
          </OptionCard>
        )}
        {customer.addresses.map((address) => {
          const selected = sameAddress(current, address)
          const outOfRegion =
            !!address.country_code &&
            !regionCountries.includes(address.country_code)
          return (
            <OptionCard
              key={address.id}
              selected={selected}
              disabled={locked || outOfRegion || saving !== null}
              onSelect={() => select(address.id, address)}
              testId="delivery-address-option"
            >
              <span className="flex w-full flex-col gap-2">
                <span className="flex items-center gap-2.5 text-sm font-semibold">
                  <RadioDot checked={selected} />
                  <span className="truncate">{addressTitle(address)}</span>
                  {address.is_default_shipping && (
                    <span className="ml-auto">
                      <StatusBadge>Default</StatusBadge>
                    </span>
                  )}
                </span>
                <AddressLines
                  address={address}
                  countryName={countryName(address.country_code)}
                />
                {outOfRegion && (
                  <span className="text-xs text-muted-foreground">
                    Not delivered to from this store
                  </span>
                )}
                {saving === address.id && (
                  <span className="text-xs text-muted-foreground">Saving…</span>
                )}
              </span>
            </OptionCard>
          )
        })}
        {cart.region && !locked && (
          <AddAddress region={cart.region} variant="compact" />
        )}
      </div>
    </CheckoutSection>
  )
}

export default DeliveryAddress

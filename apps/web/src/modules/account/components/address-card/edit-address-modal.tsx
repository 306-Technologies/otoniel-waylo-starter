import { cn } from "@waylo-commerce/ui/lib/utils"
import { StatusBadge } from "@waylo-commerce/ui/components/badge"
import { MapPinIcon, PhoneIcon, Trash2Icon } from "lucide-react"
import {
  deleteCustomerAddress,
  updateCustomerAddress,
} from "@/lib/data/customer"
import useToggleState from "@/lib/hooks/use-toggle-state"
import AddressFormSheet from "@/modules/account/components/address-card/address-form-sheet"
import Spinner from "@/modules/common/icons/spinner"
import { B2BCustomer } from "@/types/global"
import {
  IconTile,
  SMALL_BUTTON,
} from "@/modules/account/components/account-card"
import { HttpTypes } from "@medusajs/types"
import React, { useActionState, useEffect, useState } from "react"

type EditAddressProps = {
  region: HttpTypes.StoreRegion
  address: HttpTypes.StoreCustomerAddress
  customer: B2BCustomer
  isActive?: boolean
}

const EditAddress: React.FC<EditAddressProps> = ({
  region,
  address,
  customer,
  isActive = false,
}) => {
  const [removing, setRemoving] = useState(false)
  const [successState, setSuccessState] = useState(false)
  const { state, open, close: closeModal } = useToggleState(false)

  const [formState, formAction] = useActionState(updateCustomerAddress, {
    success: false,
    error: null,
    addressId: address.id,
  })

  const close = () => {
    setSuccessState(false)
    closeModal()
  }

  useEffect(() => {
    if (successState) {
      close()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [successState])

  useEffect(() => {
    if (formState.success) {
      setSuccessState(true)
    }
  }, [formState])

  const name = [address.first_name, address.last_name].filter(Boolean).join(" ")
  const country =
    region.countries?.find((c) => c.iso_2 === address.country_code)
      ?.display_name ?? address.country_code?.toUpperCase()

  const removeAddress = async () => {
    setRemoving(true)
    await deleteCustomerAddress(address.id)
    setRemoving(false)
  }

  return (
    <>
      <article
        className={cn(
          "flex flex-col gap-3 rounded-3xl bg-card px-5 pb-4 pt-5 text-card-foreground",
          isActive && "shadow-ring"
        )}
        data-testid="address-container"
      >
        <div className="flex items-center gap-1.5">
          <IconTile>
            <MapPinIcon size={15} />
          </IconTile>
          <span className="ml-auto flex flex-wrap justify-end gap-1.5">
            {address.is_default_shipping && (
              <StatusBadge color="orange">Default shipping</StatusBadge>
            )}
            {address.is_default_billing && <StatusBadge>Billing</StatusBadge>}
          </span>
        </div>
        <h2 className="text-lg font-semibold" data-testid="address-name">
          {address.address_name || name}
        </h2>
        <p className="flex flex-col text-sm leading-relaxed text-muted-foreground">
          {address.company && (
            <span data-testid="address-company">{address.company}</span>
          )}
          {address.address_name && name && <span>{name}</span>}
          <span data-testid="address-address">
            {address.address_1}
            {address.address_2 && <span>, {address.address_2}</span>}
          </span>
          <span data-testid="address-postal-city">
            {[address.postal_code, address.city].filter(Boolean).join(" ")}
            {country && `, ${country}`}
          </span>
          {address.province && (
            <span data-testid="address-province-country">
              {address.province}
            </span>
          )}
        </p>
        {address.phone && (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <PhoneIcon aria-hidden size={14} />
            {address.phone}
          </p>
        )}
        <div className="mt-auto flex items-center gap-2 border-t border-border pt-3">
          <button
            type="button"
            className={SMALL_BUTTON}
            onClick={open}
            data-testid="address-edit-button"
          >
            Edit
          </button>
          <button
            type="button"
            aria-label="Remove address"
            className="ml-auto rounded-lg p-1 text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:shadow-focus disabled:opacity-50"
            onClick={removeAddress}
            disabled={removing}
            data-testid="address-delete-button"
          >
            {removing ? <Spinner /> : <Trash2Icon aria-hidden size={15} />}
          </button>
        </div>
      </article>

      <AddressFormSheet
        open={state}
        onOpenChange={(next) => (next ? open() : close())}
        title="Edit address"
        region={region}
        address={address}
        action={formAction}
        error={formState.error}
        testId="edit-address-modal"
      />
    </>
  )
}

export default EditAddress

import { cn } from "@waylo-commerce/ui/lib/utils"
import { PlusIcon } from "lucide-react"
import { addCustomerAddress } from "@/lib/data/customer"
import { HEADER_BUTTON } from "@/modules/account/components/account-card"
import useToggleState from "@/lib/hooks/use-toggle-state"
import AddressFormSheet from "@/modules/account/components/address-card/address-form-sheet"
import { HttpTypes } from "@medusajs/types"
import { useActionState, useEffect, useState } from "react"

/**
 * Opens the new address form, from a dashed tile in the address grid (Figma "Address/New") or
 * from the account header's "New address" button.
 */
const AddAddress = ({
  region,
  variant = "tile",
}: {
  region: HttpTypes.StoreRegion
  /** `tile` fills the account address grid; `compact` fits beside the checkout options. */
  variant?: "tile" | "compact" | "button"
}) => {
  const [successState, setSuccessState] = useState(false)
  const { state, open, close: closeModal } = useToggleState(false)

  const [formState, formAction] = useActionState(addCustomerAddress, {
    success: false,
    error: null,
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

  return (
    <>
      {variant === "button" ? (
        <button type="button" className={HEADER_BUTTON} onClick={open}>
          <PlusIcon aria-hidden size={14} />
          New address
        </button>
      ) : (
        <button
          type="button"
          className={cn(
            "flex flex-col items-center justify-center gap-2.5 border-dashed border-input p-5 outline-none transition-colors focus-visible:shadow-focus",
            variant === "tile"
              ? "min-h-56 rounded-3xl border-2 hover:bg-card/60"
              : "min-h-28 rounded-2xl border text-muted-foreground hover:bg-muted/60 hover:text-foreground"
          )}
          onClick={open}
          data-testid="add-address-button"
        >
          {variant === "tile" ? (
            <span className="flex size-10 items-center justify-center rounded-xl bg-card">
              <PlusIcon aria-hidden size={17} />
            </span>
          ) : (
            <PlusIcon aria-hidden size={17} />
          )}
          <span
            className={variant === "tile" ? "font-semibold" : "font-medium"}
          >
            New address
          </span>
        </button>
      )}

      <AddressFormSheet
        open={state}
        onOpenChange={(next) => (next ? open() : close())}
        title="Add address"
        region={region}
        action={formAction}
        error={formState.error}
        testId="add-address-modal"
      />
    </>
  )
}

export default AddAddress

import { SelectPrimitive } from "@waylo-commerce/ui/components/select"
import { ChevronsUpDownIcon } from "lucide-react"
import compareAddresses from "@/lib/util/compare-addresses"
import Radio from "@/modules/common/components/radio"
import { HttpTypes } from "@medusajs/types"
import { useMemo } from "react"

type AddressSelectProps = {
  addresses: HttpTypes.StoreCustomerAddress[]
  addressInput: HttpTypes.StoreCartAddress | null
  onSelect: (
    address: HttpTypes.StoreCartAddress | undefined,
    email?: string
  ) => void
}

const AddressSelect = ({
  addresses,
  addressInput,
  onSelect,
}: AddressSelectProps) => {
  const handleSelect = (id: string) => {
    const savedAddress = addresses.find((a) => a.id === id)
    if (savedAddress) {
      onSelect(savedAddress as HttpTypes.StoreCartAddress)
    }
  }

  const selectedAddress = useMemo(() => {
    return addresses.find((a) => compareAddresses(a, addressInput))
  }, [addresses, addressInput])

  return (
    <SelectPrimitive.Root
      value={selectedAddress?.id ?? ""}
      onValueChange={handleSelect}
    >
      <SelectPrimitive.Trigger
        className="group relative w-full flex justify-between items-center px-4 py-2.5 text-left bg-card cursor-default outline-none border focus-visible:shadow-focus text-base-regular"
        data-testid="shipping-address-select"
      >
        <span className="block truncate">
          {selectedAddress ? selectedAddress.address_1 : "Choose an address"}
        </span>
        <ChevronsUpDownIcon
          size={16}
          className="transition-transform duration-200 group-data-[state=open]:rotate-180"
        />
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          className="z-20 w-[var(--radix-select-trigger-width)] max-h-60 overflow-auto text-small-regular bg-card border border-t-0 outline-none sm:text-sm data-[state=closed]:animate-out data-[state=closed]:fade-out-0 duration-100"
          data-testid="shipping-address-options"
        >
          <SelectPrimitive.Viewport>
            {addresses.map((address) => {
              return (
                <SelectPrimitive.Item
                  key={address.id}
                  value={address.id}
                  textValue={address.address_1 ?? ""}
                  className="cursor-default select-none relative pl-6 pr-10 outline-none hover:bg-muted data-[highlighted]:bg-muted py-4"
                  data-testid="shipping-address-option"
                >
                  <div className="flex gap-x-4 items-start">
                    <Radio
                      checked={selectedAddress?.id === address.id}
                      data-testid="shipping-address-radio"
                    />
                    <div className="flex flex-col">
                      <span className="text-left text-base-semi">
                        {address.first_name} {address.last_name}
                      </span>
                      {address.company && (
                        <span className="text-small-regular text-foreground">
                          {address.company}
                        </span>
                      )}
                      <div className="flex flex-col text-left text-base-regular mt-2">
                        <span>
                          {address.address_1}
                          {address.address_2 && (
                            <span>, {address.address_2}</span>
                          )}
                        </span>
                        <span>
                          {address.postal_code}, {address.city}
                        </span>
                        <span>
                          {address.province && `${address.province}, `}
                          {address.country_code?.toUpperCase()}
                        </span>
                      </div>
                    </div>
                  </div>
                </SelectPrimitive.Item>
              )
            })}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  )
}

export default AddressSelect

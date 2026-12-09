import AddAddress from "@/modules/account/components/address-card/add-address"
import EditAddress from "@/modules/account/components/address-card/edit-address-modal"
import type { B2BCustomer } from "@/types/global"
import type { HttpTypes } from "@medusajs/types"

/** The saved addresses as cards, then a tile to add one (Figma "Address grid"). */
const AddressBook = ({
  customer,
  region,
}: {
  customer: B2BCustomer
  region: HttpTypes.StoreRegion
}) => (
  <div className="grid gap-4 small:grid-cols-2 xlarge:grid-cols-3">
    {customer.addresses.map((address) => (
      <EditAddress
        region={region}
        address={address}
        key={address.id}
        customer={customer}
      />
    ))}
    <AddAddress region={region} />
  </div>
)

export default AddressBook

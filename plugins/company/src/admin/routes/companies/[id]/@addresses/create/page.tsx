import { useParams } from "react-router-dom"
import { AddAddressDrawer } from "../../../../../features/company-addresses/components/address-drawer"

const AddAddressPage = () => {
  const { id = "" } = useParams()
  return <AddAddressDrawer companyId={id} />
}

export default AddAddressPage

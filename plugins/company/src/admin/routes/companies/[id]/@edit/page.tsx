import { RouteFocusModal } from "@medusajs/dashboard/components"
import { useParams } from "react-router-dom"
import { CompanySettingsModal } from "../../../../features/companies/components/company-settings-modal"
import { useCompany } from "../../../../features/companies/queries"

const CompanySettingsPage = () => {
  const { id = "" } = useParams()
  const { data, error } = useCompany(id)

  if (error) {
    throw error
  }

  return (
    <RouteFocusModal>{data && <CompanySettingsModal company={data.company} />}</RouteFocusModal>
  )
}

export default CompanySettingsPage

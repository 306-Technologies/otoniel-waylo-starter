import { RouteDrawer } from "@medusajs/dashboard/components"
import { useParams } from "react-router-dom"
import { CompanyEditDrawer } from "../../../../features/companies/components/company-edit-drawer"
import { useCompany } from "../../../../features/companies/queries"

const CompanyEditPage = () => {
  const { id = "" } = useParams()
  const { data, error } = useCompany(id)

  if (error) {
    throw error
  }

  return (
    <RouteDrawer>
      {data && <CompanyEditDrawer company={data.company} />}
    </RouteDrawer>
  )
}

export default CompanyEditPage

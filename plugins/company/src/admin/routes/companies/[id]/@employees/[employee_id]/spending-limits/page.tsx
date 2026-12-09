import { RouteDrawer } from "@medusajs/dashboard/components"
import { useParams } from "react-router-dom"
import { useCompany } from "../../../../../../features/companies/queries"
import { SpendingLimitsDrawer } from "../../../../../../features/company-employees/components/spending-limits-drawer"
import { useCompanyEmployees } from "../../../../../../features/company-employees/queries"

const EmployeeSpendingLimitsPage = () => {
  const { id = "", employee_id = "" } = useParams()
  const company = useCompany(id)
  const employees = useCompanyEmployees(id, false)
  const employee = employees.data?.employees.find(
    (row) => row.id === employee_id
  )

  if (company.error) {
    throw company.error
  }

  return (
    <RouteDrawer prev={`/companies/${id}`}>
      {company.data && employee && (
        <SpendingLimitsDrawer
          companyId={id}
          defaultCurrency={company.data.company.currency_code}
          employee={employee}
        />
      )}
    </RouteDrawer>
  )
}

export default EmployeeSpendingLimitsPage

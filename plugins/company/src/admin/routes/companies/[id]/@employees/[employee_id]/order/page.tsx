import { RouteDrawer } from "@medusajs/dashboard/components"
import { Text } from "@medusajs/ui"
import { useParams } from "react-router-dom"
import { useCompanyEmployees } from "../../../../../../features/company-employees/queries"
import { StartOrderDrawer } from "../../../../../../features/company-sales-reps/components/start-order-drawer"

const EmployeeOrderPage = () => {
  const { id = "", employee_id = "" } = useParams()
  const employees = useCompanyEmployees(id, false)
  const employee = employees.data?.employees.find((row) => row.id === employee_id)

  return (
    <RouteDrawer prev={`/companies/${id}`}>
      {employee ? (
        <StartOrderDrawer companyId={id} employee={employee} />
      ) : (
        <RouteDrawer.Body>
          <Text size="small" className="text-ui-fg-subtle">
            {employees.isLoading
              ? "Loading…"
              : employees.isError
                ? "Couldn't load employee."
                : "Employee not found."}
          </Text>
        </RouteDrawer.Body>
      )}
    </RouteDrawer>
  )
}

export default EmployeeOrderPage

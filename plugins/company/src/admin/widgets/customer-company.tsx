import { defineWidgetConfig } from "@medusajs/admin-sdk"
import { ActionMenu, SectionRow } from "@medusajs/dashboard/components"
import type { AdminCustomer, DetailWidgetProps } from "@medusajs/framework/types"
import { BuildingStorefront, CurrencyDollar } from "@medusajs/icons"
import { Badge, Container, Heading, Text } from "@medusajs/ui"
import { Link } from "react-router-dom"
import { roleLabel } from "../features/company-employees/roles"
import { EmployeeSpendingRows } from "../features/company-widgets/components/employee-spending-rows"
import { useCustomerCompany } from "../features/company-widgets/queries"

const CustomerCompanyWidget = ({ data }: DetailWidgetProps<AdminCustomer>) => {
  const { data: result, isLoading, isError } = useCustomerCompany(data.id)
  const membership = result?.company

  return (
    <Container className="divide-y p-0">
      <div className="flex items-center justify-between px-6 py-4">
        <Heading level="h2">Company</Heading>
        {membership && (
          <ActionMenu
            groups={[
              {
                actions: [
                  {
                    icon: <CurrencyDollar />,
                    label: "Manage spending limits",
                    to: `/companies/${membership.company_id}/employees/${membership.employee_id}/spending-limits`,
                  },
                  {
                    icon: <BuildingStorefront />,
                    label: "View company",
                    to: `/companies/${membership.company_id}`,
                  },
                ],
              },
            ]}
          />
        )}
      </div>
      {isLoading ? (
        <div className="px-6 py-4">
          <Text size="small" className="text-ui-fg-subtle">
            Loading…
          </Text>
        </div>
      ) : isError ? (
        <div className="px-6 py-4">
          <Text size="small" className="text-ui-fg-error">
            Couldn't load company.
          </Text>
        </div>
      ) : !membership ? (
        <div className="px-6 py-4">
          <Text size="small" className="text-ui-fg-subtle">
            Not part of a company.
          </Text>
        </div>
      ) : (
        <>
          <SectionRow
            title="Company"
            value={
              <Link
                to={`/companies/${membership.company_id}`}
                className="text-ui-fg-interactive hover:text-ui-fg-interactive-hover"
              >
                {membership.company_name}
              </Link>
            }
          />
          <SectionRow
            title="Role"
            value={
              <div className="flex items-center gap-x-2">
                <Badge size="2xsmall">{roleLabel(membership.role)}</Badge>
                {membership.status === "invited" && (
                  <Badge size="2xsmall" color="orange">
                    Invited
                  </Badge>
                )}
              </div>
            }
          />
          {membership.spending_limits.length === 0 ? (
            <SectionRow title="Spending limit" value="No limit" />
          ) : (
            membership.spending_limits.map((limit) => (
              <EmployeeSpendingRows
                key={limit.id}
                companyId={membership.company_id}
                employeeId={membership.employee_id}
                currencyCode={limit.currency_code}
              />
            ))
          )}
        </>
      )}
    </Container>
  )
}

export const config = defineWidgetConfig({
  zone: "customer.details.side.after",
})

export default CustomerCompanyWidget

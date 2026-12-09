import { currencySymbolMap } from "@/lib/constants"
import { retrieveCustomer } from "@/lib/data/customer"
import { FEATURES } from "@/lib/features"
import {
  AccountCard,
  AccountColumns,
  DetailRow,
} from "@/modules/account/components/account-card"
import AccountSpinner from "@/modules/account/components/account-spinner"
import CompanyCard, {
  COMPANY_STATUS,
} from "@/modules/account/components/company-card"
import EmployeesCard from "@/modules/account/components/employees-card"
import InviteEmployeeCard from "@/modules/account/components/invite-employee-card"
import {
  createFileRoute,
  getRouteApi,
  notFound,
  useMatch,
} from "@tanstack/react-router"
import type { FC } from "react"

const mainRoute = getRouteApi("/$countryCode/_main")

// The account layout renders the header before this page's loader data may be ready.
const CompanySubtitle: FC = () => {
  const data = useMatch({
    from: "/$countryCode/_main/account/_dashboard/company",
    shouldThrow: false,
  })?.loaderData
  if (!data) return null
  const { company } = data.employee
  return (
    <>
      {company.name} · {COMPANY_STATUS[company.status].label} trade account ·{" "}
      {company.currency_code.toUpperCase()}
    </>
  )
}

export const Route = createFileRoute(
  "/$countryCode/_main/account/_dashboard/company"
)({
  staticData: {
    accountHeader: {
      title: "Company",
      Subtitle: CompanySubtitle,
      ownCards: true,
    },
  },
  loader: async () => {
    const customer = await retrieveCustomer()

    if (!customer?.employee) {
      throw notFound()
    }

    return { employee: customer.employee }
  },
  head: () => ({ meta: [{ title: "Company" }] }),
  pendingComponent: AccountSpinner,
  component: Company,
})

/** Figma "Account page · Workshop · Company". */
function Company() {
  const { employee } = Route.useLoaderData()
  const { credit } = mainRoute.useLoaderData()
  const { company, permissions } = employee
  const canManageEmployees = permissions.includes("manage_employees")
  const symbol = currencySymbolMap[company.currency_code]

  return (
    <AccountColumns
      main={
        <>
          <CompanyCard
            company={company}
            canEdit={permissions.includes("manage_company")}
          />
          {canManageEmployees && <EmployeesCard currentEmployee={employee} />}
          {FEATURES.invites && canManageEmployees && (
            <InviteEmployeeCard company={company} />
          )}
        </>
      }
      side={
        <AccountCard title="Trade terms" testId="trade-terms-card">
          <DetailRow label="Account type">Trade</DetailRow>
          <DetailRow label="Payment">
            {credit?.status === "active"
              ? `Invoice · Net ${credit.terms_days}`
              : "Pay at checkout"}
          </DetailRow>
          <DetailRow label="Currency">
            {company.currency_code.toUpperCase()}
            {symbol && ` (${symbol})`}
          </DetailRow>
        </AccountCard>
      }
    />
  )
}

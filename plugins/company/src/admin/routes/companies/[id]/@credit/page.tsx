import { RouteDrawer } from "@medusajs/dashboard/components"
import { useParams } from "react-router-dom"
import { useCompany } from "../../../../features/companies/queries"
import { CreditDrawer } from "../../../../features/company-credit/components/credit-drawer"
import { useCompanyCredit } from "../../../../features/company-credit/queries"

const CompanyCreditPage = () => {
  const { id = "" } = useParams()
  const company = useCompany(id)
  const credit = useCompanyCredit(id)

  if (company.error || credit.error) {
    throw company.error ?? credit.error
  }

  return (
    <RouteDrawer>
      {company.data && credit.data && (
        <CreditDrawer
          companyId={id}
          companyCurrency={company.data.company.currency_code}
          credit={credit.data.company_credit}
        />
      )}
    </RouteDrawer>
  )
}

export default CompanyCreditPage

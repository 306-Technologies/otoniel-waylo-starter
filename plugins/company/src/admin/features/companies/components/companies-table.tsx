import { Plus } from "@medusajs/icons"
import { ConfigurableDataTable } from "@waylo-commerce/admin-ui"
import { companiesTableAdapter } from "../tables/companies-table-adapter"

export const CompaniesTable = () => (
  <ConfigurableDataTable
    adapter={companiesTableAdapter}
    subHeading="Manage the businesses that buy from your store."
    actions={[{ label: "Create", icon: <Plus />, to: "create" }]}
  />
)

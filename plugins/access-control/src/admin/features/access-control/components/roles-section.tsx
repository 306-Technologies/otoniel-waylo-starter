import { ConfigurableDataTable } from "@waylo-commerce/admin-ui"
import { rolesTableAdapter } from "../tables/roles-table-adapter"

export const RolesSection = () => (
  <ConfigurableDataTable
    adapter={rolesTableAdapter}
    layout="auto"
    subHeading="Manage what each role can see and change."
    actions={[{ label: "Create", to: "create" }]}
  />
)

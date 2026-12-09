import { ConfigurableDataTable } from "@waylo-commerce/admin-ui"
import { usersTableAdapter } from "../tables/users-table-adapter"

export const UsersSection = () => (
  <ConfigurableDataTable
    adapter={usersTableAdapter}
    layout="auto"
    subHeading="Assign roles to admin users."
  />
)

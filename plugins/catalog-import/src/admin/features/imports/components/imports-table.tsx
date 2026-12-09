import { ConfigurableDataTable } from "@waylo-commerce/admin-ui"
import { importsTableAdapter } from "../tables/imports-table-adapter"

export const ImportsTable = () => (
  <ConfigurableDataTable
    adapter={importsTableAdapter}
    heading="Import"
    subHeading="Import products from another platform or a CSV file."
    actions={[{ label: "New import", to: "create" }]}
  />
)

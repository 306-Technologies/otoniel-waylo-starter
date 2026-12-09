import { Plus } from "@medusajs/icons"
import { ConfigurableDataTable } from "@waylo-commerce/admin-ui"
import { attributesTableAdapter } from "../tables/attributes-table-adapter"

export const AttributesSection = () => (
  <ConfigurableDataTable
    adapter={attributesTableAdapter}
    subHeading="Describe products with specifications buyers can filter by."
    actions={[{ label: "Create", icon: <Plus />, to: "create" }]}
  />
)

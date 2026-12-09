import { defineRouteConfig } from "@medusajs/admin-sdk"
import { LayoutComposer } from "@medusajs/dashboard/components"
import { ArrowDownTray } from "@medusajs/icons"
import { ImportsTable } from "../../features/imports/components/imports-table"

const ImportsPage = () => (
  <LayoutComposer
    widgetsZonePrefix="import.list"
    preferredLayoutId="core:single-column"
    sections={{
      main: (
        <LayoutComposer.Entry id="ImportsTable">
          <ImportsTable />
        </LayoutComposer.Entry>
      ),
    }}
  />
)

export const config = defineRouteConfig({
  label: "Import",
  icon: ArrowDownTray,
  nested: "/products",
})

export const handle = {
  breadcrumb: () => "Import",
}

export default ImportsPage

import { defineRouteConfig } from "@medusajs/admin-sdk"
import { LayoutComposer } from "@medusajs/dashboard/components"
import { BoltSolid } from "@medusajs/icons"
import { AutomationsSection } from "../../../features/automations/components/automations-section"

// Widgets can be added to this page in the `automation.list` zone.
const AutomationsPage = () => (
  <LayoutComposer
    widgetsZonePrefix="automation.list"
    preferredLayoutId="core:single-column"
    sections={{
      main: (
        <LayoutComposer.Entry id="AutomationsTable">
          <AutomationsSection />
        </LayoutComposer.Entry>
      ),
    }}
  />
)

export const config = defineRouteConfig({
  label: "Automations",
  icon: BoltSolid,
})

export const handle = {
  breadcrumb: () => "Automations",
}

export default AutomationsPage

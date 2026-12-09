import { defineRouteConfig } from "@medusajs/admin-sdk"
import { LayoutComposer } from "@medusajs/dashboard/components"
import { DocumentText } from "@medusajs/icons"
import { InvoiceSettingsSection } from "../../../features/invoice-settings/components/invoice-settings-section"

const InvoiceSettingsPage = () => (
  <LayoutComposer
    widgetsZonePrefix="invoice_settings.details"
    preferredLayoutId="core:single-column"
    sections={{
      main: (
        <LayoutComposer.Entry id="InvoiceSettingsSection">
          <InvoiceSettingsSection />
        </LayoutComposer.Entry>
      ),
    }}
  />
)

export const config = defineRouteConfig({
  label: "Invoices",
  icon: DocumentText,
})

export const handle = {
  breadcrumb: () => "Invoices",
}

export default InvoiceSettingsPage

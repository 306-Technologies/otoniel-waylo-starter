import { RouteDrawer } from "@medusajs/dashboard/components"
import { InvoiceSettingsDrawer } from "../../../../features/invoice-settings/components/invoice-settings-drawer"
import { useInvoiceSettings } from "../../../../features/invoice-settings/queries"

const EditInvoiceSettingsPage = () => {
  const { data, error } = useInvoiceSettings()

  if (error) {
    throw error
  }

  return <RouteDrawer>{data && <InvoiceSettingsDrawer settings={data.invoice_settings} />}</RouteDrawer>
}

export default EditInvoiceSettingsPage

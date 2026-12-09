import { ActionMenu, SectionRow, Thumbnail } from "@medusajs/dashboard/components"
import { PencilSquare } from "@medusajs/icons"
import { Container, Text } from "@medusajs/ui"
import { PageHeader } from "@waylo-commerce/admin-ui"
import { useInvoiceSettings } from "../queries"

const NUMBER_DIGITS = 6

export const InvoiceSettingsSection = () => {
  const { data, isLoading, isError } = useInvoiceSettings()
  const settings = data?.invoice_settings

  return (
    <Container className="divide-y p-0">
      <PageHeader
        title="Invoices"
        description="Manage the details printed on order invoices."
        actions={
          settings && (
            <ActionMenu groups={[{ actions: [{ icon: <PencilSquare />, label: "Edit", to: "edit" }] }]} />
          )
        }
      />
      {isLoading && (
        <Text size="small" className="text-ui-fg-subtle px-6 py-4">
          Loading…
        </Text>
      )}
      {isError && (
        <Text size="small" className="text-ui-fg-error px-6 py-4">
          Couldn't load invoice settings.
        </Text>
      )}
      {settings && (
        <>
          <SectionRow title="Company name" value={settings.company_name} />
          <SectionRow
            title="Address"
            value={settings.address ? <span className="whitespace-pre-line">{settings.address}</span> : null}
          />
          <SectionRow title="Tax ID" value={settings.tax_id} />
          <SectionRow title="Email" value={settings.email} />
          <SectionRow title="Phone" value={settings.phone} />
          <SectionRow
            title="Logo"
            value={settings.logo_url ? <Thumbnail src={settings.logo_url} alt="Logo" /> : null}
          />
          <SectionRow
            title="Next number"
            value={`${settings.number_prefix}${String(settings.next_number).padStart(NUMBER_DIGITS, "0")}`}
          />
          <SectionRow
            title="Notes"
            value={settings.notes ? <span className="whitespace-pre-line">{settings.notes}</span> : null}
          />
        </>
      )}
    </Container>
  )
}

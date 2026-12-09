import { ActionMenu, NoRecords, SectionRow } from "@medusajs/dashboard/components"
import { ArrowDownTray, ArrowPath } from "@medusajs/icons"
import { Badge, Container, Heading, Text, toast } from "@medusajs/ui"
import { formatDateAndTime } from "@waylo-commerce/utils"
import { useDownloadOrderInvoice, useGenerateOrderInvoice } from "../mutations"
import { useOrderInvoice } from "../queries"

export const OrderInvoiceSection = ({ orderId }: { orderId: string }) => {
  const { data, isLoading, isError } = useOrderInvoice(orderId)
  const generate = useGenerateOrderInvoice(orderId)
  const download = useDownloadOrderInvoice(orderId)
  const invoice = data?.invoice ?? null

  const runGenerate = async () => {
    try {
      await generate.mutateAsync()
      toast.success(invoice ? "Invoice regenerated" : "Invoice created")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't generate invoice")
    }
  }

  const runDownload = async () => {
    if (!invoice) {
      return
    }
    try {
      await download.mutateAsync(invoice)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't download invoice")
    }
  }

  return (
    <Container className="divide-y p-0">
      <div className="flex items-center justify-between px-6 py-4">
        <Heading level="h2">Invoice</Heading>
        {data && (
          <ActionMenu
            groups={[
              {
                actions: [
                  ...(invoice
                    ? [{ icon: <ArrowDownTray />, label: "Download", onClick: runDownload, disabled: download.isPending }]
                    : []),
                  {
                    icon: <ArrowPath />,
                    label: invoice ? "Regenerate" : "Generate",
                    onClick: runGenerate,
                    disabled: generate.isPending,
                  },
                ],
              },
            ]}
          />
        )}
      </div>
      {isLoading && (
        <Text size="small" className="text-ui-fg-subtle px-6 py-4">
          Loading…
        </Text>
      )}
      {isError && (
        <Text size="small" className="text-ui-fg-error px-6 py-4">
          Couldn't load invoice.
        </Text>
      )}
      {data && !invoice && <NoRecords title="No invoice" message="There is no invoice to display." />}
      {invoice && (
        <>
          <SectionRow title="Number" value={invoice.number} />
          <SectionRow title="Issued" value={formatDateAndTime(invoice.issued_at)} />
          {invoice.status === "stale" && (
            <SectionRow
              title="Status"
              value={
                <Badge size="2xsmall" color="orange">
                  Out of date
                </Badge>
              }
            />
          )}
        </>
      )}
    </Container>
  )
}

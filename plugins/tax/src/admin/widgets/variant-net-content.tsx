import { defineWidgetConfig } from "@medusajs/admin-sdk"
import { NoRecords, SectionRow } from "@medusajs/dashboard/components"
import type { AdminProductVariant, DetailWidgetProps } from "@medusajs/framework/types"
import { PencilSquare, Trash } from "@medusajs/icons"
import { Container, Heading, Text, toast, usePrompt } from "@medusajs/ui"
import { ActionMenu } from "@waylo-commerce/admin-ui"
import { useDeleteNetContent, useVariantNetContent } from "../features/net-content/queries"
import { formatVolume, formatWeight } from "../features/net-content/types"

const VariantNetContentWidget = ({ data }: DetailWidgetProps<AdminProductVariant>) => {
  const { data: result, isPending, isError } = useVariantNetContent(data.id)
  const remove = useDeleteNetContent(data.id)
  const prompt = usePrompt()
  const measure = result?.variant_measure ?? null

  const onRemove = async () => {
    const confirmed = await prompt({
      title: "Remove net content?",
      description: "Per weight or volume tax rules will no longer tax this variant.",
      confirmText: "Remove",
      cancelText: "Cancel",
    })
    if (!confirmed) {
      return
    }
    try {
      await remove.mutateAsync()
      toast.success("Net content removed")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't remove net content")
    }
  }

  return (
    <Container className="divide-y p-0">
      <div className="flex items-center justify-between px-6 py-4">
        <Heading level="h2">Net content</Heading>
        <ActionMenu
          groups={[
            {
              actions: [
                {
                  icon: <PencilSquare />,
                  label: measure ? "Edit" : "Add",
                  to: `/products/${data.product_id}/variants/${data.id}/net-content`,
                },
              ],
            },
            ...(measure ? [{ actions: [{ icon: <Trash />, label: "Remove", onClick: onRemove }] }] : []),
          ]}
        />
      </div>
      {isPending ? (
        <div className="px-6 py-4">
          <Text size="small" className="text-ui-fg-subtle">
            Loading…
          </Text>
        </div>
      ) : isError ? (
        <div className="px-6 py-4">
          <Text size="small" className="text-ui-fg-error">
            Couldn't load net content.
          </Text>
        </div>
      ) : measure ? (
        <>
          <SectionRow title="Net weight" value={measure.net_weight ? formatWeight(measure.net_weight) : "-"} />
          <SectionRow title="Net volume" value={measure.net_volume ? formatVolume(measure.net_volume) : "-"} />
        </>
      ) : (
        <NoRecords
          className="h-[180px]"
          title="No net content"
          message="There's no net content to display."
        />
      )}
    </Container>
  )
}

export const config = defineWidgetConfig({
  zone: "product_variant.details.side.after",
})

export default VariantNetContentWidget

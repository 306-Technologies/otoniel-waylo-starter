import { defineWidgetConfig } from "@medusajs/admin-sdk"
import { NoRecords, SectionRow } from "@medusajs/dashboard/components"
import type { AdminProductVariant, DetailWidgetProps } from "@medusajs/framework/types"
import { PencilSquare, Plus, Trash } from "@medusajs/icons"
import { Badge, Container, Heading, Text, toast, usePrompt } from "@medusajs/ui"
import { ActionMenu } from "@waylo-commerce/admin-ui"
import { useSetPriceTiers } from "../features/price-tiers/mutations"
import { useVariantPriceTiers } from "../features/price-tiers/queries"
import { describeRange, formatAmount, groupPriceTiers, type PriceTierGroup } from "../features/price-tiers/types"

const VariantPriceTiersWidget = ({ data }: DetailWidgetProps<AdminProductVariant>) => {
  const { data: result, isPending, isError } = useVariantPriceTiers(data.id)
  const save = useSetPriceTiers(data.id)
  const prompt = usePrompt()
  const path = `/products/${data.product_id}/variants/${data.id}/price-tiers`
  const groups = groupPriceTiers(result?.price_tiers ?? [])

  const onRemove = async (group: PriceTierGroup) => {
    const confirmed = await prompt({
      title: "Remove these price tiers?",
      description: `Buyers in ${group.price_list.title} will pay the regular price for any quantity.`,
      confirmText: "Remove",
      cancelText: "Cancel",
    })
    if (!confirmed) {
      return
    }
    try {
      await save.mutateAsync({ price_list_id: group.price_list.id, currency_code: group.currency_code, tiers: [] })
      toast.success("Price tiers removed")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't remove price tiers")
    }
  }

  return (
    <Container className="divide-y p-0">
      <div className="flex items-center justify-between px-6 py-4">
        <Heading level="h2">Price tiers</Heading>
        <ActionMenu groups={[{ actions: [{ icon: <Plus />, label: "Add", to: path }] }]} />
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
            Couldn't load price tiers.
          </Text>
        </div>
      ) : groups.length ? (
        groups.map((group) => {
          const query = new URLSearchParams({
            price_list_id: group.price_list.id,
            currency_code: group.currency_code,
          })
          return (
            <div key={group.key} className="divide-y">
              <div className="flex items-center justify-between px-6 py-4">
                <div className="flex items-center gap-x-2">
                  <Text size="small" weight="plus" leading="compact">
                    {group.price_list.title} · {group.currency_code.toUpperCase()}
                  </Text>
                  {group.price_list.status === "draft" && (
                    <Badge size="2xsmall" color="grey">
                      Draft
                    </Badge>
                  )}
                </div>
                <ActionMenu
                  groups={[
                    { actions: [{ icon: <PencilSquare />, label: "Edit", to: `${path}?${query}` }] },
                    { actions: [{ icon: <Trash />, label: "Remove", onClick: () => onRemove(group) }] },
                  ]}
                />
              </div>
              {group.tiers.map((tier) => (
                <SectionRow
                  key={tier.id}
                  title={describeRange(tier)}
                  value={formatAmount(tier.amount, tier.currency_code)}
                />
              ))}
            </div>
          )
        })
      ) : (
        <NoRecords className="h-[180px]" title="No price tiers" message="There are no price tiers to display." />
      )}
    </Container>
  )
}

export const config = defineWidgetConfig({
  zone: "product_variant.details.after",
})

export default VariantPriceTiersWidget

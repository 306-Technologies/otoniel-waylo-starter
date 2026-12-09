import { defineWidgetConfig } from "@medusajs/admin-sdk"
import type { AdminProduct, DetailWidgetProps } from "@medusajs/framework/types"
import { PencilSquare, Trash } from "@medusajs/icons"
import { Button, Container, Heading, Text, toast, usePrompt } from "@medusajs/ui"
import { Link } from "react-router-dom"
import { ActionMenu } from "@waylo-commerce/admin-ui"
import { RuleSummary } from "../features/quantity-rules/components/rule-summary"
import { soldByLabel } from "../features/quantity-rules/describe"
import { useDeleteQuantityRule } from "../features/quantity-rules/mutations"
import { useProductQuantityRule } from "../features/quantity-rules/queries"
import { removalCopy } from "../features/quantity-rules/removal"
import type { RuleTarget } from "../features/quantity-rules/types"

// The rule every variant of the product follows unless it has its own, so a
// product with many variants needs one rule plus the exceptions.
const ProductQuantityRuleWidget = ({ data }: DetailWidgetProps<AdminProduct>) => {
  const target: RuleTarget = { kind: "product", productId: data.id }
  const { data: result, isPending, isError } = useProductQuantityRule(data.id)
  const remove = useDeleteQuantityRule(target)
  const prompt = usePrompt()
  const rule = result?.quantity_rule ?? null
  const removal = removalCopy(target, false)

  const onRemove = async () => {
    const confirmed = await prompt({
      title: removal.title,
      description: removal.description,
      confirmText: "Remove",
      cancelText: "Cancel",
    })
    if (!confirmed) {
      return
    }
    try {
      await remove.mutateAsync()
      toast.success("Quantity rules removed")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't remove the quantity rules")
    }
  }

  const editPath = `/products/${data.id}/quantity-rule`

  return (
    <Container className="divide-y p-0">
      <div className="flex items-center justify-between gap-x-4 px-6 py-4">
        <div className="flex flex-col">
          <Heading level="h2">Quantity rules</Heading>
          <Text size="small" className="text-ui-fg-subtle">
            {rule ? `All variants · ${soldByLabel(rule)}` : "All variants"}
          </Text>
        </div>
        {rule ? (
          <ActionMenu
            groups={[
              { actions: [{ icon: <PencilSquare />, label: "Edit", to: editPath }] },
              { actions: [{ icon: <Trash />, label: removal.action, onClick: onRemove }] },
            ]}
          />
        ) : (
          !isPending &&
          !isError && (
            <Button size="small" variant="secondary" asChild>
              <Link to={editPath}>Create</Link>
            </Button>
          )
        )}
      </div>
      <RuleSummary
        rule={rule}
        isPending={isPending}
        isError={isError}
        emptyMessage="Set one rule for every variant. A variant can still have its own rule."
      />
      {rule && (
        <div className="px-6 py-4">
          <Text size="small" className="text-ui-fg-subtle">
            Variants with their own rule keep it. Each variant is counted on its own.
          </Text>
        </div>
      )}
    </Container>
  )
}

export const config = defineWidgetConfig({
  zone: "product.details.side.after",
})

export default ProductQuantityRuleWidget

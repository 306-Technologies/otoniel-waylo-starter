import { defineWidgetConfig } from "@medusajs/admin-sdk"
import type { AdminProductVariant, DetailWidgetProps } from "@medusajs/framework/types"
import { PencilSquare, SquareTwoStack, Trash } from "@medusajs/icons"
import { Badge, Button, Container, Heading, Text, toast, usePrompt } from "@medusajs/ui"
import { Link } from "react-router-dom"
import { ActionMenu } from "@waylo-commerce/admin-ui"
import { RuleSummary } from "../features/quantity-rules/components/rule-summary"
import { soldByLabel } from "../features/quantity-rules/describe"
import { useDeleteQuantityRule } from "../features/quantity-rules/mutations"
import { useProductQuantityRule, useVariantQuantityRule } from "../features/quantity-rules/queries"
import { removalCopy } from "../features/quantity-rules/removal"
import type { RuleTarget } from "../features/quantity-rules/types"

// Shows the rule the variant follows: its own, or the product's it inherits.
const VariantQuantityRuleWidget = ({ data }: DetailWidgetProps<AdminProductVariant>) => {
  const productId = data.product_id ?? ""
  const target: RuleTarget = { kind: "variant", productId, variantId: data.id }
  const own = useVariantQuantityRule(data.id)
  const product = useProductQuantityRule(productId)
  const remove = useDeleteQuantityRule(target)
  const prompt = usePrompt()

  const ownRule = own.data?.quantity_rule ?? null
  const productRule = product.data?.quantity_rule ?? null
  const rule = ownRule ?? productRule
  const isPending = own.isPending || product.isPending
  const isError = own.isError || product.isError
  const removal = removalCopy(target, productRule !== null)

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
      toast.success(productRule ? "Override removed" : "Quantity rules removed")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't remove the quantity rules")
    }
  }

  const editPath = `/products/${productId}/variants/${data.id}/quantity-rule`
  const productPath = `/products/${productId}/quantity-rule`

  const actions = ownRule ? (
    <ActionMenu
      groups={[
        { actions: [{ icon: <PencilSquare />, label: "Edit", to: editPath }] },
        { actions: [{ icon: <Trash />, label: removal.action, onClick: onRemove }] },
      ]}
    />
  ) : productRule ? (
    <ActionMenu
      groups={[
        {
          actions: [
            { icon: <SquareTwoStack />, label: "Override for this variant", to: editPath },
            { icon: <PencilSquare />, label: "Edit product rule", to: productPath },
          ],
        },
      ]}
    />
  ) : (
    !isPending &&
    !isError && (
      <Button size="small" variant="secondary" asChild>
        <Link to={editPath}>Create</Link>
      </Button>
    )
  )

  return (
    <Container className="divide-y p-0">
      <div className="flex items-center justify-between gap-x-4 px-6 py-4">
        <div className="flex flex-col gap-y-1">
          <div className="flex items-center gap-x-2">
            <Heading level="h2">Quantity rules</Heading>
            {ownRule && productRule && (
              <Badge size="2xsmall" color="orange">
                Overrides product
              </Badge>
            )}
            {!ownRule && productRule && <Badge size="2xsmall">From product</Badge>}
          </div>
          {rule && (
            <Text size="small" className="text-ui-fg-subtle">
              {soldByLabel(rule)}
            </Text>
          )}
        </div>
        {actions}
      </div>
      <RuleSummary
        rule={rule}
        isPending={isPending}
        isError={isError}
        emptyMessage="Set a rule for this variant, or one on the product for all its variants."
      />
    </Container>
  )
}

export const config = defineWidgetConfig({
  zone: "product_variant.details.side.after",
})

export default VariantQuantityRuleWidget

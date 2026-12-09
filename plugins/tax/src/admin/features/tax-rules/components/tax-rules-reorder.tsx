import { RouteDrawer, useRouteModal } from "@medusajs/dashboard/components"
import { Badge, Button, Text, toast } from "@medusajs/ui"
import { SortableList } from "@waylo-commerce/admin-ui"
import { useState } from "react"
import { describeTaxRule } from "../describe"
import { useReorderTaxRules } from "../mutations"
import type { TaxRule } from "../types"

// Sets the order tax lines are listed in on carts, orders and invoices. Amounts don't change.
export const TaxRulesReorder = ({ rules }: { rules: TaxRule[] }) => {
  const { handleSuccess } = useRouteModal()
  const [ordered, setOrdered] = useState(rules)
  const reorder = useReorderTaxRules()
  const changed = ordered.some((rule, index) => rule.id !== rules[index]?.id)

  const onSave = async () => {
    try {
      await reorder.mutateAsync(ordered)
      toast.success("Tax rules reordered")
      handleSuccess()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't reorder tax rules")
    }
  }

  return (
    <div className="flex h-full flex-col">
      <RouteDrawer.Header>
        <RouteDrawer.Title>Reorder tax rules</RouteDrawer.Title>
        <RouteDrawer.Description>
          Set the order tax lines appear in on carts, orders and invoices.
        </RouteDrawer.Description>
      </RouteDrawer.Header>
      <RouteDrawer.Body className="overflow-y-auto">
        <SortableList
          items={ordered}
          getId={(rule) => rule.id}
          onChange={setOrdered}
          handleLabel={(rule) => `Move ${rule.name}`}
          renderItem={(rule) => (
            <div className="flex items-center justify-between gap-x-3">
              <div className="flex min-w-0 items-center gap-x-2">
                <Text size="small" weight="plus" className="truncate">
                  {rule.name}
                </Text>
                <Badge size="2xsmall">{rule.code}</Badge>
              </div>
              <Text size="small" className="text-ui-fg-subtle truncate">
                {describeTaxRule(rule)}
              </Text>
            </div>
          )}
        />
      </RouteDrawer.Body>
      <RouteDrawer.Footer>
        <RouteDrawer.Close asChild>
          <Button size="small" variant="secondary" type="button">
            Cancel
          </Button>
        </RouteDrawer.Close>
        <Button size="small" type="button" disabled={!changed} isLoading={reorder.isPending} onClick={onSave}>
          Save
        </Button>
      </RouteDrawer.Footer>
    </div>
  )
}

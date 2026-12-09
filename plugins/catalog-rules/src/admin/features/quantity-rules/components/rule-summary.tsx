import { NoRecords, SectionRow } from "@medusajs/dashboard/components"
import { Badge, Text } from "@medusajs/ui"
import { allowedQuantities, type RuleShape, ruleRows } from "../describe"

/** The body of a quantity rules card: the rule's rows and the first quantities buyers can order. */
export const RuleSummary = ({
  rule,
  isPending,
  isError,
  emptyMessage,
}: {
  rule: RuleShape | null
  isPending: boolean
  isError: boolean
  emptyMessage: string
}) => {
  if (isPending) {
    return (
      <div className="px-6 py-4">
        <Text size="small" className="text-ui-fg-subtle">
          Loading…
        </Text>
      </div>
    )
  }
  if (isError) {
    return (
      <div className="px-6 py-4">
        <Text size="small" className="text-ui-fg-error">
          The quantity rules couldn't be loaded.
        </Text>
      </div>
    )
  }
  if (!rule) {
    return <NoRecords message={emptyMessage} />
  }
  return (
    <>
      {ruleRows(rule).map((row) => (
        <SectionRow key={row.label} title={row.label} value={row.value} />
      ))}
      <div className="flex flex-col gap-y-2 px-6 py-4">
        <Text size="small" weight="plus" className="text-ui-fg-subtle">
          Buyers can order
        </Text>
        <div className="flex flex-wrap items-center gap-2">
          {allowedQuantities(rule, 3).map((quantity) => (
            <Badge key={quantity} size="2xsmall" rounded="full">
              {quantity}
            </Badge>
          ))}
          <Text size="small" className="text-ui-fg-subtle">
            and so on
          </Text>
        </div>
      </div>
    </>
  )
}

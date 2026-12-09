import { NoRecords } from "@medusajs/dashboard/components"
import { PencilSquare, Trash } from "@medusajs/icons"
import { Badge, Button, Container, Text, toast, usePrompt } from "@medusajs/ui"
import { ActionMenu, PageHeader } from "@waylo-commerce/admin-ui"
import { Link } from "react-router-dom"
import { describeTargets, describeTaxRule } from "../describe"
import { useDeleteTaxRule } from "../mutations"
import { useTaxRegionForRules, useTaxRules } from "../queries"
import { taxRegionLabel } from "../types"
import type { TaxRule } from "../types"

export const PROVIDER_ID = "tp_rules_waylo"

const METHOD_LABELS: Record<TaxRule["method"], string> = {
  percentage: "Percentage",
  flat: "Flat",
  per_unit: "Per unit",
  volume: "Volume",
  per_measure: "Per weight or volume",
}

type TaxRulesSectionProps = {
  taxRegionId: string
  /** "widget" renders the compact card on the tax region page, "page" the full tax rules page. */
  variant?: "page" | "widget"
}

export const TaxRulesSection = ({ taxRegionId, variant = "page" }: TaxRulesSectionProps) => {
  const isWidget = variant === "widget"
  // The widget sits on the tax region page, so it links into the tax rules routes by full path.
  const base = isWidget ? `/settings/tax-regions/${taxRegionId}/tax-rules/` : ""
  const rules = useTaxRules(taxRegionId)
  const region = useTaxRegionForRules(taxRegionId)
  const remove = useDeleteTaxRule()
  const prompt = usePrompt()
  const usesProvider = region.data?.effective_provider_id === PROVIDER_ID

  const onDelete = async (rule: TaxRule) => {
    const confirmed = await prompt({
      title: `Delete ${rule.name}?`,
      description: "New carts and orders will no longer get this tax.",
      confirmText: "Delete",
      cancelText: "Cancel",
    })
    if (!confirmed) {
      return
    }
    try {
      await remove.mutateAsync(rule.id)
      toast.success("Tax rule deleted")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't delete tax rule")
    }
  }

  return (
    <Container className="divide-y p-0">
      <PageHeader
        size={isWidget ? "small" : "base"}
        title={!isWidget && region.data ? `Tax rules for ${taxRegionLabel(region.data)}` : "Tax rules"}
        description={
          isWidget
            ? undefined
            : "Extra taxes charged on top of the tax region's rate."
        }
        actionsClassName="lg:self-center"
        actions={
          <>
            {(rules.data?.tax_rules.length ?? 0) > 1 && (
              <Button size="small" variant="secondary" asChild>
                <Link to={`${base}reorder`}>Reorder</Link>
              </Button>
            )}
            <Button size="small" variant="secondary" asChild>
              <Link to={`${base}create`}>Create</Link>
            </Button>
          </>
        }
      />
      {region.data && !usesProvider && (
        <Text size="small" className="text-ui-fg-subtle px-6 py-4">
          {region.data.is_province
            ? `These rules apply once the country's tax region uses the Waylo Commerce tax rules provider (${PROVIDER_ID}).`
            : `These rules apply once this tax region uses the Waylo Commerce tax rules provider (${PROVIDER_ID}).`}
        </Text>
      )}
      {rules.isLoading && (
        <Text size="small" className="text-ui-fg-subtle px-6 py-4">
          Loading…
        </Text>
      )}
      {rules.isError && (
        <Text size="small" className="text-ui-fg-error px-6 py-4">
          Couldn't load tax rules.
        </Text>
      )}
      {rules.data && rules.data.tax_rules.length === 0 && (
        <NoRecords title="No tax rules" message="There are no tax rules to display." />
      )}
      {rules.data?.tax_rules.map((rule) => (
        <div key={rule.id} className="flex items-center justify-between gap-x-4 px-6 py-4">
          <div className="flex min-w-0 flex-col gap-y-1">
            <div className="flex items-center gap-x-2">
              <Text size="small" weight="plus" className="truncate">
                {rule.name}
              </Text>
              <Badge size="2xsmall">{rule.code}</Badge>
              <Badge size="2xsmall" color="blue">
                {METHOD_LABELS[rule.method]}
              </Badge>
            </div>
            <Text size="small" className="text-ui-fg-subtle">
              {describeTaxRule(rule)} · {describeTargets(rule)}
            </Text>
          </div>
          <ActionMenu
            groups={[
              {
                actions: [
                  { icon: <PencilSquare />, label: "Edit", to: `${base}edit/${rule.id}` },
                  { icon: <Trash />, label: "Delete", onClick: () => onDelete(rule) },
                ],
              },
            ]}
          />
        </div>
      ))}
    </Container>
  )
}

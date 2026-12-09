import { standardSchemaResolver } from "@hookform/resolvers/standard-schema"
import { RouteDrawer, useRouteModal } from "@medusajs/dashboard/components"
import { Button, toast } from "@medusajs/ui"
import { FormProvider, useForm } from "react-hook-form"
import { useSaveTaxRule } from "../mutations"
import { useRuleTargets } from "../queries"
import { TaxRuleFormSchema, toFormValues, toTaxRuleBody, type TaxRuleFormValues } from "../schemas/tax-rule-form.schema"
import type { TaxRule } from "../types"
import { TaxRuleCalculationSection, TaxRuleDetailsSection, TaxRuleProductsSection } from "./tax-rule-sections"

// Editing a rule: the create form's sections stacked in a drawer, since the merchant already knows the rule.
export const TaxRuleDrawer = ({ taxRegionId, rule }: { taxRegionId: string; rule: TaxRule }) => {
  const { handleSuccess } = useRouteModal()
  const targets = useRuleTargets()
  const save = useSaveTaxRule(taxRegionId, rule.id)
  const form = useForm<TaxRuleFormValues>({
    resolver: standardSchemaResolver(TaxRuleFormSchema),
    defaultValues: toFormValues(rule, targets.currencies[0] ?? ""),
  })

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await save.mutateAsync(toTaxRuleBody(values))
      toast.success("Tax rule saved")
      handleSuccess()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't save tax rule")
    }
  })

  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={onSubmit} className="flex h-full flex-col">
        <RouteDrawer.Header>
          <RouteDrawer.Title>Edit tax rule</RouteDrawer.Title>
        </RouteDrawer.Header>
        <RouteDrawer.Body className="flex flex-col gap-y-8 overflow-y-auto">
          <TaxRuleDetailsSection compact />
          <TaxRuleCalculationSection compact />
          <TaxRuleProductsSection />
        </RouteDrawer.Body>
        <RouteDrawer.Footer>
          <RouteDrawer.Close asChild>
            <Button size="small" variant="secondary" type="button">
              Cancel
            </Button>
          </RouteDrawer.Close>
          <Button size="small" type="submit" isLoading={save.isPending}>
            Save
          </Button>
        </RouteDrawer.Footer>
      </form>
    </FormProvider>
  )
}

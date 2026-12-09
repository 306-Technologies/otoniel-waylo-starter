import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import { useRouteModal } from "@medusajs/dashboard/components";
import { Heading, Text, toast } from "@medusajs/ui";
import { StepFocusForm } from "@waylo-commerce/admin-ui";
import { useForm } from "react-hook-form";
import { useSaveTaxRule } from "../mutations";
import { useRuleTargets, useTaxRules } from "../queries";
import {
  STEP_FIELDS,
  TaxRuleFormSchema,
  toFormValues,
  toTaxRuleBody,
  type TaxRuleFormValues,
} from "../schemas/tax-rule-form.schema";
import {
  TaxRuleCalculationSection,
  TaxRuleDetailsSection,
  TaxRuleProductsSection,
  TaxRuleSummary,
} from "./tax-rule-sections";

const StepTitle = ({
  title,
  description,
}: {
  title: string;
  description?: string;
}) => (
  <div className="flex flex-col gap-y-1">
    <Heading level="h1">{title}</Heading>
    {description && (
      <Text size="small" className="text-ui-fg-subtle">
        {description}
      </Text>
    )}
  </div>
);

// Creating a rule in three steps (details, calculation, products), so each screen asks one question.
export const TaxRuleCreateForm = ({ taxRegionId }: { taxRegionId: string }) => {
  const { handleSuccess } = useRouteModal();
  const targets = useRuleTargets();
  const save = useSaveTaxRule(taxRegionId);
  const existing = useTaxRules(taxRegionId);
  const form = useForm<TaxRuleFormValues>({
    resolver: standardSchemaResolver(TaxRuleFormSchema),
    defaultValues: toFormValues(undefined, targets.currencies[0] ?? ""),
  });

  const onSubmit = async (values: TaxRuleFormValues) => {
    try {
      // A new rule is listed last; the order is changed with Reorder on the tax rules list.
      const last = Math.max(
        -1,
        ...(existing.data?.tax_rules ?? []).map((rule) => rule.priority),
      );
      await save.mutateAsync(
        toTaxRuleBody({
          ...values,
          priority: String(Math.min(last + 1, 1000)),
        }),
      );
      toast.success("Tax rule created");
      handleSuccess();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Couldn't create tax rule",
      );
    }
  };

  return (
    <StepFocusForm
      form={form}
      onSubmit={onSubmit}
      submitLabel="Create tax rule"
      isSubmitting={save.isPending}
      steps={[
        {
          id: "details",
          label: "Details",
          fields: STEP_FIELDS.details,
          content: (
            <>
              <StepTitle
                title="Create tax rule"
                description="Add a tax such as excise, deposits or eco fees on top of the tax region's rate."
              />
              <TaxRuleDetailsSection />
            </>
          ),
        },
        {
          id: "calculation",
          label: "Calculation",
          fields: STEP_FIELDS.calculation,
          content: (
            <>
              <StepTitle title="Calculation" />
              <TaxRuleCalculationSection />
            </>
          ),
        },
        {
          id: "products",
          label: "Products",
          fields: STEP_FIELDS.products,
          content: (
            <>
              <StepTitle title="Products" />
              <TaxRuleProductsSection />
              <TaxRuleSummary />
            </>
          ),
        },
      ]}
    />
  );
};

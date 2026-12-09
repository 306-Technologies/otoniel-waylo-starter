import { Combobox } from "@medusajs/dashboard/components";
import { Trash } from "@medusajs/icons";
import { Button, IconButton, Input, Select, Text } from "@medusajs/ui";
import {
  Callout,
  ChoiceCards,
  Field,
  FormSection,
  SummaryCard,
} from "@waylo-commerce/admin-ui";
import {
  Controller,
  useFieldArray,
  useFormContext,
  useWatch,
} from "react-hook-form";
import { describeExample, describeTaxRule, formAmounts } from "../describe";
import { useMeasuredProducts, useRuleTargets } from "../queries";
import {
  MEASURES,
  METHODS,
  type TaxRuleFormValues,
  type TaxRuleScope,
} from "../schemas/tax-rule-form.schema";
import type { TargetOption } from "../types";

// The parts of the tax rule form, shared by the create steps and the edit drawer.
// `compact` lays them out for the narrow drawer.

type SectionProps = { compact?: boolean };

const SCOPES: { value: TaxRuleScope; label: string; description: string }[] = [
  {
    value: "all",
    label: "All products",
    description: "Every product sold in this tax region.",
  },
  {
    value: "specific",
    label: "Specific products",
    description:
      "Products with any of the types, categories or tags you choose.",
  },
];

export const TaxRuleDetailsSection = ({ compact }: SectionProps) => {
  const {
    register,
    formState: { errors },
  } = useFormContext<TaxRuleFormValues>();
  return (
    <FormSection title="">
      <div
        className={compact ? "flex flex-col gap-y-4" : "grid grid-cols-2 gap-4"}
      >
        <Field label="Name" htmlFor="name" error={errors.name?.message}>
          <Input
            id="name"
            placeholder="Beverage excise"
            {...register("name")}
          />
        </Field>
        <Field label="Code" htmlFor="code" error={errors.code?.message}>
          <Input id="code" placeholder="EXCISE-BEV" {...register("code")} />
        </Field>
      </div>
    </FormSection>
  );
};

export const TaxRuleCalculationSection = ({ compact }: SectionProps) => {
  const {
    control,
    register,
    formState: { errors },
  } = useFormContext<TaxRuleFormValues>();
  const targets = useRuleTargets();
  const tiers = useFieldArray({ control, name: "volume_tiers" });
  const values = useWatch({ control }) as TaxRuleFormValues;
  const method = values.method;
  const example = describeExample(values);

  return (
    <>
      <FormSection title="How is the tax calculated?">
        <Controller
          control={control}
          name="method"
          render={({ field }) => (
            <ChoiceCards
              aria-label="Method"
              value={field.value}
              onValueChange={field.onChange}
              options={METHODS}
            />
          )}
        />
      </FormSection>

      <FormSection
        title={
          method === "percentage"
            ? "Rate"
            : method === "volume"
              ? "Tiers"
              : "Amount"
        }
        description={
          method === "percentage"
            ? "Charged on the line's price before discounts."
            : method === "volume"
              ? "The highest tier a line reaches prices every unit on it."
              : method === "per_measure"
                ? "Variants without net content and lines in other currencies aren't taxed."
                : "Lines in other currencies aren't taxed."
        }
      >
        {method === "percentage" ? (
          <div className={compact ? "" : "grid grid-cols-2 gap-4"}>
            <Field label="Rate (%)" htmlFor="rate" error={errors.rate?.message}>
              <Input
                id="rate"
                type="number"
                min={0}
                max={100}
                step="0.0001"
                placeholder="5"
                {...register("rate")}
              />
            </Field>
          </div>
        ) : (
          <div
            className={
              compact ? "flex flex-col gap-y-4" : "grid grid-cols-2 gap-4"
            }
          >
            <Field
              label="Currency"
              htmlFor="currency_code"
              error={errors.currency_code?.message}
            >
              <Controller
                control={control}
                name="currency_code"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <Select.Trigger id="currency_code">
                      <Select.Value placeholder="Choose a currency" />
                    </Select.Trigger>
                    <Select.Content>
                      {targets.currencies.map((code) => (
                        <Select.Item key={code} value={code}>
                          {code.toUpperCase()}
                        </Select.Item>
                      ))}
                    </Select.Content>
                  </Select>
                )}
              />
              {targets.failed.currencies && (
                <Text size="small" className="text-ui-fg-error">
                  Couldn't load currencies.
                </Text>
              )}
            </Field>
            {(method === "flat" ||
              method === "per_unit" ||
              method === "per_measure") && (
              <Field
                label={
                  method === "flat"
                    ? "Amount per line"
                    : method === "per_unit"
                      ? "Amount per unit"
                      : "Amount"
                }
                htmlFor="amount"
                error={errors.amount?.message}
              >
                <Input
                  id="amount"
                  type="number"
                  min={0}
                  step="0.0001"
                  placeholder="2.00"
                  {...register("amount")}
                />
              </Field>
            )}
            {method === "per_measure" && (
              <>
                <Field
                  label="Charged on"
                  htmlFor="measure"
                  error={errors.measure?.message}
                >
                  <Controller
                    control={control}
                    name="measure"
                    render={({ field }) => (
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                      >
                        <Select.Trigger id="measure">
                          <Select.Value />
                        </Select.Trigger>
                        <Select.Content>
                          {MEASURES.map((measure) => (
                            <Select.Item
                              key={measure.value}
                              value={measure.value}
                            >
                              {measure.label}
                            </Select.Item>
                          ))}
                        </Select.Content>
                      </Select>
                    )}
                  />
                </Field>
                <Field
                  label={`Per (${MEASURES.find((measure) => measure.value === values.measure)?.unit ?? "g"})`}
                  htmlFor="measure_quantity"
                  error={errors.measure_quantity?.message}
                >
                  <Input
                    id="measure_quantity"
                    type="number"
                    min={1}
                    step="1"
                    placeholder="100"
                    {...register("measure_quantity")}
                  />
                </Field>
              </>
            )}
          </div>
        )}

        {method === "volume" && (
          <div className="flex flex-col gap-y-2">
            <div className="divide-y overflow-hidden rounded-lg border">
              {tiers.fields.map((tier, index) => (
                <div
                  key={tier.id}
                  className="grid grid-cols-[1fr_1fr_auto] items-end gap-x-3 px-4 py-3"
                >
                  <Field
                    label="From quantity"
                    htmlFor={`tier-${index}-quantity`}
                    error={errors.volume_tiers?.[index]?.min_quantity?.message}
                  >
                    <Input
                      id={`tier-${index}-quantity`}
                      type="number"
                      min={1}
                      step="1"
                      {...register(`volume_tiers.${index}.min_quantity`)}
                    />
                  </Field>
                  <Field
                    label={`Tax per unit${values.currency_code ? ` (${values.currency_code.toUpperCase()})` : ""}`}
                    htmlFor={`tier-${index}-amount`}
                    error={errors.volume_tiers?.[index]?.amount?.message}
                  >
                    <Input
                      id={`tier-${index}-amount`}
                      type="number"
                      min={0}
                      step="0.0001"
                      {...register(`volume_tiers.${index}.amount`)}
                    />
                  </Field>
                  <IconButton
                    type="button"
                    variant="transparent"
                    aria-label="Remove tier"
                    disabled={tiers.fields.length === 1}
                    onClick={() => tiers.remove(index)}
                  >
                    <Trash />
                  </IconButton>
                </div>
              ))}
            </div>
            {errors.volume_tiers?.message && (
              <Text size="small" className="text-ui-fg-error">
                {errors.volume_tiers.message}
              </Text>
            )}
            <Button
              type="button"
              size="small"
              variant="secondary"
              className="self-start"
              onClick={() => tiers.append({ min_quantity: "", amount: "" })}
            >
              Add tier
            </Button>
          </div>
        )}
      </FormSection>

      {example && (
        <Callout variant="example" title="Example">
          {example}
        </Callout>
      )}
    </>
  );
};

const toOptions = (options: TargetOption[]) =>
  options.map((option) => ({ value: option.id, label: option.label }));

export const TaxRuleProductsSection = () => {
  const {
    control,
    formState: { errors },
  } = useFormContext<TaxRuleFormValues>();
  const targets = useRuleTargets();
  const scope = useWatch({ control, name: "scope" });
  const method = useWatch({ control, name: "method" });
  const measure = useWatch({ control, name: "measure" });
  const perMeasure = method === "per_measure";
  const measured = useMeasuredProducts(
    measure,
    perMeasure && scope === "specific",
  );
  const measureLabel = measure === "volume" ? "net volume" : "net weight";
  const pickers = [
    ...(perMeasure
      ? [
          {
            name: "product_ids",
            label: `Products with a ${measureLabel}`,
            options: measured.data ?? [],
            failed: measured.isError,
          } as const,
        ]
      : []),
    {
      name: "product_type_ids",
      label: "Product types",
      options: targets.productTypes,
      failed: targets.failed.productTypes,
    },
    {
      name: "category_ids",
      label: "Categories",
      options: targets.categories,
      failed: targets.failed.categories,
    },
    {
      name: "tag_ids",
      label: "Tags",
      options: targets.tags,
      failed: targets.failed.tags,
    },
  ] as const;

  return (
    <>
      <FormSection
        title="Which products does it apply to?"
        description="Shipping is never taxed by rules."
      >
        <Controller
          control={control}
          name="scope"
          render={({ field }) => (
            <ChoiceCards
              aria-label="Products"
              value={field.value}
              onValueChange={field.onChange}
              options={SCOPES}
              error={errors.scope?.message}
            />
          )}
        />
        {scope === "specific" &&
          pickers.map((picker) => (
            <Field key={picker.name} label={picker.label} htmlFor={picker.name}>
              {picker.failed ? (
                <Text size="small" className="text-ui-fg-error">
                  Couldn't load these options.
                </Text>
              ) : (
                <Controller
                  control={control}
                  name={picker.name}
                  render={({ field }) => (
                    <Combobox
                      id={picker.name}
                      value={field.value}
                      onChange={(next) => field.onChange(next ?? [])}
                      options={toOptions(picker.options)}
                      displayMode="chips"
                      noResultsPlaceholder={
                        picker.options.length
                          ? undefined
                          : picker.name === "product_ids"
                            ? `No products with a ${measureLabel}`
                            : "No options"
                      }
                    />
                  )}
                />
              )}
            </Field>
          ))}
      </FormSection>
    </>
  );
};

const capitalize = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);

// Reads the whole rule back in plain sentences before it's saved.
export const TaxRuleSummary = () => {
  const { control } = useFormContext<TaxRuleFormValues>();
  const values = useWatch({ control }) as TaxRuleFormValues;
  const targets = useRuleTargets();
  const perMeasure = values.method === "per_measure";
  const measured = useMeasuredProducts(
    values.measure,
    perMeasure && values.scope === "specific",
  );
  const amounts = formAmounts(values);
  const names = (ids: string[], options: TargetOption[]) =>
    ids.map((id) => options.find((option) => option.id === id)?.label ?? id);
  const matched = [
    ...(perMeasure ? names(values.product_ids, measured.data ?? []) : []),
    ...names(values.product_type_ids, targets.productTypes),
    ...names(values.category_ids, targets.categories),
    ...names(values.tag_ids, targets.tags),
  ];

  const items = [
    [values.name.trim(), values.code.trim() && `(${values.code.trim()})`]
      .filter(Boolean)
      .join(" "),
    amounts ? capitalize(describeTaxRule(amounts)) : "",
    values.scope === "all"
      ? "On every product"
      : matched.length
        ? `On products in ${matched.join(", ")}`
        : "",
    perMeasure ? `Only variants with a net ${values.measure}` : "",
    "Added on top of the tax region's rate",
  ].filter(Boolean);

  return <SummaryCard items={items} />;
};

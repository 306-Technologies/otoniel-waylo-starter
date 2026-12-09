import { standardSchemaResolver } from "@hookform/resolvers/standard-schema"
import { RouteFocusModal, useRouteModal } from "@medusajs/dashboard/components"
import { Badge, Button, Heading, Text, toast, usePrompt } from "@medusajs/ui"
import { ChoiceCards, Field, FormSection, PreviewCard, SuffixInput } from "@waylo-commerce/admin-ui"
import { Controller, useForm, useWatch } from "react-hook-form"
import { allowedQuantities, productPageHint, refusedExamples, stepHint, type RuleShape } from "../describe"
import { useDeleteQuantityRule, useSaveQuantityRule } from "../mutations"
import { useProductQuantityRule, useVariantQuantityRule } from "../queries"
import { removalCopy } from "../removal"
import {
  formRule,
  minimumAfterSwitch,
  QuantityRuleFormSchema,
  type QuantityRuleFormValues,
  toFormValues,
  toQuantityRuleBody,
} from "../schemas/quantity-rule-form.schema"
import type { RuleTarget, SoldBy } from "../types"

const SOLD_BY: { value: SoldBy; label: string; description: string }[] = [
  {
    value: "unit",
    label: "Individual units",
    description:
      "Buyers pick any number of units, optionally with a minimum or a step size. Example: at least 10, in steps of 5.",
  },
  {
    value: "case",
    label: "Full cases",
    description:
      "Buyers order whole cases only. The cart counts units, in multiples of the case size. Example: cases of 24, at least 2.",
  },
]

const LoadError = () => (
  <RouteFocusModal.Body className="px-6 py-16">
    <Text className="text-ui-fg-error">The quantity rules couldn't be loaded.</Text>
  </RouteFocusModal.Body>
)

/** Edits a variant's own rule. Without one, the form starts from the product's rule it overrides. */
export const VariantQuantityRuleModal = ({ productId, variantId }: { productId: string; variantId: string }) => {
  const own = useVariantQuantityRule(variantId)
  const product = useProductQuantityRule(productId)

  return (
    <RouteFocusModal prev={`/products/${productId}/variants/${variantId}`}>
      {own.isError || product.isError ? (
        <LoadError />
      ) : own.isPending || product.isPending ? null : (
        <QuantityRuleForm
          target={{ kind: "variant", productId, variantId }}
          rule={own.data.quantity_rule}
          productRule={product.data.quantity_rule}
        />
      )}
    </RouteFocusModal>
  )
}

/** Edits the rule every variant of the product follows unless it has its own. */
export const ProductQuantityRuleModal = ({ productId }: { productId: string }) => {
  const { data, isPending, isError } = useProductQuantityRule(productId)

  return (
    <RouteFocusModal prev={`/products/${productId}`}>
      {isError ? (
        <LoadError />
      ) : isPending ? null : (
        <QuantityRuleForm target={{ kind: "product", productId }} rule={data.quantity_rule} productRule={null} />
      )}
    </RouteFocusModal>
  )
}

// What buyers can and can't order with the rule as it stands, and the note they see on the product page.
const RulePreview = ({ rule }: { rule: RuleShape }) => {
  const refused = refusedExamples(rule)
  const hint = productPageHint(rule)
  return (
    <PreviewCard title="What buyers can order">
      <div className="flex flex-wrap items-center gap-2">
        {allowedQuantities(rule, 5).map((quantity) => (
          <Badge key={quantity} size="small" rounded="full">
            {quantity}
          </Badge>
        ))}
        <Text size="small" className="text-ui-fg-subtle">
          and so on
        </Text>
      </div>
      {refused.length > 0 && (
        <Text size="small" className="text-ui-fg-subtle">
          <span className="font-medium">Refused:</span>{" "}
          {refused.map((example) => `${example.quantity} (${example.reason})`).join(", ")}
        </Text>
      )}
      <div className="border-ui-border-base flex items-center gap-x-2 border-t pt-3">
        <Text size="small" className="text-ui-fg-subtle">
          On the product page:
        </Text>
        {hint ? (
          <Badge size="small">{hint}</Badge>
        ) : (
          <Text size="small" className="text-ui-fg-subtle">
            no note
          </Text>
        )}
      </div>
    </PreviewCard>
  )
}

const QuantityRuleForm = ({
  target,
  rule,
  productRule,
}: {
  target: RuleTarget
  /** The rule being edited, or null when there is none yet. */
  rule: RuleShape | null
  /** For a variant: its product's rule, which its own rule overrides. */
  productRule: RuleShape | null
}) => {
  const { handleSuccess } = useRouteModal()
  const save = useSaveQuantityRule(target)
  const remove = useDeleteQuantityRule(target)
  const forProduct = target.kind === "product"
  const removal = removalCopy(target, productRule !== null)
  const prompt = usePrompt()
  const {
    register,
    control,
    getValues,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<QuantityRuleFormValues>({
    resolver: standardSchemaResolver(QuantityRuleFormSchema),
    defaultValues: toFormValues(rule ?? productRule),
  })
  const values = useWatch({ control }) as QuantityRuleFormValues
  const byCase = values.sold_by === "case"
  const current = formRule(values)

  const onSubmit = handleSubmit(async (formValues) => {
    try {
      await save.mutateAsync(toQuantityRuleBody(formValues))
      toast.success("Quantity rules saved")
      handleSuccess()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't save the quantity rules")
    }
  })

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
      handleSuccess()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't remove the quantity rules")
    }
  }

  const incrementField = (
    <Field
      label={byCase ? "Units per case" : "Order in steps of"}
      htmlFor="increment"
      hint={byCase ? "How many units one case holds." : current ? stepHint(current) : undefined}
      error={errors.increment?.message}
    >
      <SuffixInput id="increment" type="number" min={1} step={1} suffix="units" {...register("increment")} />
    </Field>
  )
  const minimumField = (
    <Field
      label="Minimum order"
      htmlFor="minimum"
      hint={
        byCase
          ? current
            ? `= ${current.min_quantity} units.`
            : "The fewest cases a buyer can order."
          : "The smallest quantity a buyer can order."
      }
      error={errors.minimum?.message}
    >
      <SuffixInput
        id="minimum"
        type="number"
        min={1}
        step={1}
        suffix={byCase ? "cases" : "units"}
        {...register("minimum")}
      />
    </Field>
  )

  return (
    <form noValidate onSubmit={onSubmit} className="flex h-full flex-col overflow-hidden">
      <RouteFocusModal.Header />
      <RouteFocusModal.Body className="flex flex-1 flex-col overflow-y-auto">
        <div className="flex justify-center px-6 py-16">
          <div className="flex w-full max-w-2xl flex-col gap-y-8">
            <div className="flex flex-col gap-y-1">
              <RouteFocusModal.Title asChild>
                <Heading level="h1">{forProduct ? "Quantity rules for all variants" : "Quantity rules"}</Heading>
              </RouteFocusModal.Title>
              <RouteFocusModal.Description asChild>
                <Text size="small" className="text-ui-fg-subtle">
                  {forProduct
                    ? "Applies to every variant of this product, including ones added later, unless a variant has its own rule. Each variant is counted on its own."
                    : productRule
                      ? "This variant's own rule replaces the product's rule for it. Carts and checkout refuse anything else, and buyers see the rule on the product page."
                      : "Control which quantities buyers can order of this variant. Carts and checkout refuse anything else, and buyers see the rule on the product page."}
                </Text>
              </RouteFocusModal.Description>
            </div>

            <FormSection title={forProduct ? "How are the variants sold?" : "How is this variant sold?"}>
              <Controller
                control={control}
                name="sold_by"
                render={({ field }) => (
                  <ChoiceCards
                    aria-label={forProduct ? "How are the variants sold?" : "How is this variant sold?"}
                    value={field.value}
                    onValueChange={(next) => {
                      setValue("minimum", minimumAfterSwitch(getValues(), next), { shouldValidate: false })
                      field.onChange(next)
                    }}
                    options={SOLD_BY}
                  />
                )}
              />
            </FormSection>

            <FormSection
              title={byCase ? "Case size and minimum" : "Minimum and step size"}
              description={
                byCase
                  ? "Buyers add whole cases. Quantities are counted in units."
                  : "Leave the step size at 1 to allow any quantity from the minimum."
              }
            >
              <div className="grid grid-cols-2 gap-4">
                {byCase ? incrementField : minimumField}
                {byCase ? minimumField : incrementField}
              </div>
            </FormSection>

            {current && <RulePreview rule={current} />}
          </div>
        </div>
      </RouteFocusModal.Body>
      <RouteFocusModal.Footer>
        <div className="flex w-full items-center justify-between gap-x-2">
          <div>
            {rule && (
              <Button size="small" variant="secondary" type="button" isLoading={remove.isPending} onClick={onRemove}>
                {removal.action}
              </Button>
            )}
          </div>
          <div className="flex items-center gap-x-2">
            <RouteFocusModal.Close asChild>
              <Button size="small" variant="secondary" type="button">
                Cancel
              </Button>
            </RouteFocusModal.Close>
            <Button size="small" type="submit" isLoading={save.isPending}>
              Save
            </Button>
          </div>
        </div>
      </RouteFocusModal.Footer>
    </form>
  )
}

import { RouteFocusModal, useRouteModal } from "@medusajs/dashboard/components"
import { Button, Checkbox, Heading, Input, Label, Select, Text, toast } from "@medusajs/ui"
import { Field } from "@waylo-commerce/admin-ui"
import { Controller, type Control, useForm } from "react-hook-form"
import { useSetProductAttributeValues } from "../mutations"
import {
  type ProductValuesFormValues,
  toValuesBody,
  toValuesForm,
  UNSET,
} from "../values-form"
import type { ProductAttribute, ProductAttributeValue } from "../types"

const ValueInput = ({
  attribute,
  control,
}: {
  attribute: ProductAttribute
  control: Control<ProductValuesFormValues>
}) => (
  <Controller
    control={control}
    name={`values.${attribute.id}`}
    render={({ field }) => {
      const text = typeof field.value === "string" ? field.value : ""
      const ids = Array.isArray(field.value) ? field.value : []
      switch (attribute.type) {
        case "multi_select":
          return (
            <div className="flex flex-col gap-y-2">
              {attribute.options.map((option) => (
                <div key={option.id} className="flex items-center gap-x-2">
                  <Checkbox
                    id={`${attribute.id}-${option.id}`}
                    checked={ids.includes(option.id)}
                    onCheckedChange={(checked) =>
                      field.onChange(
                        checked === true ? [...ids, option.id] : ids.filter((id) => id !== option.id)
                      )
                    }
                  />
                  <Label htmlFor={`${attribute.id}-${option.id}`} size="small">
                    {option.value}
                  </Label>
                </div>
              ))}
            </div>
          )
        case "select":
        case "boolean":
          return (
            <Select value={text || UNSET} onValueChange={field.onChange}>
              <Select.Trigger id={attribute.id}>
                <Select.Value />
              </Select.Trigger>
              <Select.Content>
                <Select.Item value={UNSET}>Not set</Select.Item>
                {attribute.type === "boolean" ? (
                  <>
                    <Select.Item value="true">Yes</Select.Item>
                    <Select.Item value="false">No</Select.Item>
                  </>
                ) : (
                  attribute.options.map((option) => (
                    <Select.Item key={option.id} value={option.id}>
                      {option.value}
                    </Select.Item>
                  ))
                )}
              </Select.Content>
            </Select>
          )
        default:
          return (
            <Input
              id={attribute.id}
              type={attribute.type === "number" ? "number" : "text"}
              step={attribute.type === "number" ? "any" : undefined}
              value={text}
              onChange={field.onChange}
              onBlur={field.onBlur}
            />
          )
      }
    }}
  />
)

export const ProductValuesForm = ({
  productId,
  attributes,
  current,
}: {
  productId: string
  attributes: ProductAttribute[]
  current: ProductAttributeValue[]
}) => {
  const { handleSuccess } = useRouteModal()
  const save = useSetProductAttributeValues(productId)
  const { control, handleSubmit, setError, formState } = useForm<ProductValuesFormValues>({
    defaultValues: toValuesForm(attributes, current),
  })

  const onSubmit = handleSubmit(async (values) => {
    const result = toValuesBody(attributes, values)
    if (!result.ok) {
      setError(`values.${result.attributeId}`, { message: "Enter a number" })
      return
    }
    try {
      await save.mutateAsync(result.body)
      toast.success("Attributes saved")
      handleSuccess()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't save attributes")
    }
  })

  return (
    <form noValidate onSubmit={onSubmit} className="flex h-full flex-col overflow-hidden">
      <RouteFocusModal.Header />
      <RouteFocusModal.Body className="flex flex-1 justify-center overflow-y-auto px-6 py-16">
        <div className="flex w-full max-w-[560px] flex-col gap-y-6">
          <div>
            <RouteFocusModal.Title asChild>
              <Heading level="h1">Attributes</Heading>
            </RouteFocusModal.Title>
            <RouteFocusModal.Description asChild>
              <Text size="small" className="text-ui-fg-subtle">
                Set this product's specifications.
              </Text>
            </RouteFocusModal.Description>
          </div>
          {attributes.map((attribute) => (
            <Field
              key={attribute.id}
              label={attribute.unit ? `${attribute.label} (${attribute.unit})` : attribute.label}
              htmlFor={attribute.type === "multi_select" ? undefined : attribute.id}
              error={formState.errors.values?.[attribute.id]?.message}
            >
              <ValueInput attribute={attribute} control={control} />
            </Field>
          ))}
        </div>
      </RouteFocusModal.Body>
      <RouteFocusModal.Footer>
        <div className="flex items-center justify-end gap-x-2">
          <RouteFocusModal.Close asChild>
            <Button size="small" variant="secondary" type="button">
              Cancel
            </Button>
          </RouteFocusModal.Close>
          <Button size="small" type="submit" isLoading={save.isPending}>
            Save
          </Button>
        </div>
      </RouteFocusModal.Footer>
    </form>
  )
}

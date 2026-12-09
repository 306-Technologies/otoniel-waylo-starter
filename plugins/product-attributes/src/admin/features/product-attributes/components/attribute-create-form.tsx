import { standardSchemaResolver } from "@hookform/resolvers/standard-schema"
import { RouteFocusModal, useRouteModal } from "@medusajs/dashboard/components"
import { Button, Heading, Input, Select, Text, toast } from "@medusajs/ui"
import { ChipInput, Field } from "@waylo-commerce/admin-ui"
import { Controller, useForm, useWatch } from "react-hook-form"
import { useCreateProductAttribute } from "../mutations"
import {
  AttributeFormSchema,
  type AttributeFormValues,
  emptyAttributeForm,
  toCreateBody,
  toHandle,
} from "../schemas/attribute-form.schema"
import { ATTRIBUTE_TYPES, isChoiceType, TYPE_LABELS } from "../types"
import { SWITCH_HINTS, SwitchRow } from "./switch-row"

export const AttributeCreateForm = () => {
  const { handleSuccess } = useRouteModal()
  const create = useCreateProductAttribute()
  const {
    register,
    control,
    setValue,
    getFieldState,
    handleSubmit,
    formState: { errors },
  } = useForm<AttributeFormValues>({
    resolver: standardSchemaResolver(AttributeFormSchema),
    defaultValues: emptyAttributeForm(),
  })
  const type = useWatch({ control, name: "type" })

  const onSubmit = handleSubmit(async (values) => {
    try {
      const { product_attribute } = await create.mutateAsync(toCreateBody(values))
      toast.success("Product attribute created")
      handleSuccess(`/settings/product-attributes/${product_attribute.id}`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't create product attribute")
    }
  })

  const label = register("label", {
    onChange: (event: { target: { value: string } }) => {
      if (!getFieldState("handle").isDirty) {
        setValue("handle", toHandle(event.target.value))
      }
    },
  })

  return (
    <form noValidate onSubmit={onSubmit} className="flex h-full flex-col overflow-hidden">
      <RouteFocusModal.Header />
      <RouteFocusModal.Body className="flex flex-1 justify-center overflow-y-auto px-6 py-16">
        <div className="flex w-full max-w-[560px] flex-col gap-y-6">
          <div>
            <RouteFocusModal.Title asChild>
              <Heading level="h1">Create product attribute</Heading>
            </RouteFocusModal.Title>
            <RouteFocusModal.Description asChild>
              <Text size="small" className="text-ui-fg-subtle">
                Add a specification products can have, such as material or voltage.
              </Text>
            </RouteFocusModal.Description>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field label="Label" error={errors.label?.message} required>
              <Input {...label} />
            </Field>
            <Field label="Handle" error={errors.handle?.message} required>
              <Input {...register("handle")} />
            </Field>
            <Field label="Type" htmlFor="type" error={errors.type?.message} required>
              <Controller
                control={control}
                name="type"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <Select.Trigger id="type">
                      <Select.Value />
                    </Select.Trigger>
                    <Select.Content>
                      {ATTRIBUTE_TYPES.map((value) => (
                        <Select.Item key={value} value={value}>
                          {TYPE_LABELS[value]}
                        </Select.Item>
                      ))}
                    </Select.Content>
                  </Select>
                )}
              />
            </Field>
            <Field label="Rank" error={errors.rank?.message}>
              <Input type="number" min={0} step={1} {...register("rank")} />
            </Field>
            {type === "number" && (
              <Field label="Unit" error={errors.unit?.message} optional>
                <Input placeholder="mm" {...register("unit")} />
              </Field>
            )}
          </div>
          {isChoiceType(type) && (
            <Field label="Options" htmlFor="options" error={errors.options?.message}>
              <Controller
                control={control}
                name="options"
                render={({ field }) => (
                  <ChipInput
                    name="options"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    placeholder="Type an option and press Enter"
                  />
                )}
              />
            </Field>
          )}
          <div className="flex flex-col gap-y-4">
            <Controller
              control={control}
              name="is_filterable"
              render={({ field }) => (
                <SwitchRow
                  id="is_filterable"
                  label="Filterable"
                  hint={SWITCH_HINTS.is_filterable}
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              )}
            />
            <Controller
              control={control}
              name="is_visible"
              render={({ field }) => (
                <SwitchRow
                  id="is_visible"
                  label="Visible"
                  hint={SWITCH_HINTS.is_visible}
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              )}
            />
          </div>
        </div>
      </RouteFocusModal.Body>
      <RouteFocusModal.Footer>
        <div className="flex items-center justify-end gap-x-2">
          <RouteFocusModal.Close asChild>
            <Button size="small" variant="secondary" type="button">
              Cancel
            </Button>
          </RouteFocusModal.Close>
          <Button size="small" type="submit" isLoading={create.isPending}>
            Create
          </Button>
        </div>
      </RouteFocusModal.Footer>
    </form>
  )
}

import { standardSchemaResolver } from "@hookform/resolvers/standard-schema"
import { RouteDrawer, useRouteModal } from "@medusajs/dashboard/components"
import { Button, Input, toast } from "@medusajs/ui"
import { Field } from "@waylo-commerce/admin-ui"
import { Controller, useForm } from "react-hook-form"
import { useUpdateProductAttribute } from "../mutations"
import {
  AttributeEditFormSchema,
  type AttributeEditFormValues,
  toEditFormValues,
  toUpdateBody,
} from "../schemas/attribute-form.schema"
import type { ProductAttribute } from "../types"
import { SWITCH_HINTS, SwitchRow } from "./switch-row"

export const AttributeEditDrawer = ({ attribute }: { attribute: ProductAttribute }) => {
  const { handleSuccess } = useRouteModal()
  const update = useUpdateProductAttribute(attribute.id)
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<AttributeEditFormValues>({
    resolver: standardSchemaResolver(AttributeEditFormSchema),
    defaultValues: toEditFormValues(attribute),
  })

  const onSubmit = handleSubmit(async (values) => {
    try {
      await update.mutateAsync(toUpdateBody(attribute, values))
      toast.success("Product attribute saved")
      handleSuccess()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't save product attribute")
    }
  })

  return (
    <form noValidate onSubmit={onSubmit} className="flex h-full flex-col">
      <RouteDrawer.Header>
        <RouteDrawer.Title>Edit product attribute</RouteDrawer.Title>
      </RouteDrawer.Header>
      <RouteDrawer.Body className="flex flex-col gap-y-6 overflow-y-auto">
        <Field label="Label" error={errors.label?.message} required>
          <Input {...register("label")} />
        </Field>
        {attribute.type === "number" && (
          <Field label="Unit" error={errors.unit?.message} optional>
            <Input placeholder="mm" {...register("unit")} />
          </Field>
        )}
        <Field label="Rank" error={errors.rank?.message}>
          <Input type="number" min={0} step={1} {...register("rank")} />
        </Field>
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
      </RouteDrawer.Body>
      <RouteDrawer.Footer>
        <div className="flex items-center justify-end gap-x-2">
          <RouteDrawer.Close asChild>
            <Button size="small" variant="secondary" type="button">
              Cancel
            </Button>
          </RouteDrawer.Close>
          <Button size="small" type="submit" isLoading={update.isPending}>
            Save
          </Button>
        </div>
      </RouteDrawer.Footer>
    </form>
  )
}

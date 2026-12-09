import { standardSchemaResolver } from "@hookform/resolvers/standard-schema"
import { RouteDrawer, useRouteModal } from "@medusajs/dashboard/components"
import { Button, Input, toast } from "@medusajs/ui"
import { Field } from "@waylo-commerce/admin-ui"
import { useForm } from "react-hook-form"
import { useCreateProductAttributeOption, useUpdateProductAttributeOption } from "../mutations"
import { OptionFormSchema, type OptionFormValues } from "../schemas/attribute-form.schema"
import type { ProductAttribute, ProductAttributeOption } from "../types"

export const OptionDrawer = ({
  attribute,
  option,
}: {
  attribute: ProductAttribute
  option?: ProductAttributeOption
}) => {
  const { handleSuccess } = useRouteModal()
  const create = useCreateProductAttributeOption(attribute.id)
  const update = useUpdateProductAttributeOption(attribute.id, option?.id ?? "")
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<OptionFormValues>({
    resolver: standardSchemaResolver(OptionFormSchema),
    defaultValues: {
      value: option?.value ?? "",
      rank: String(option?.rank ?? attribute.options.length),
    },
  })

  const onSubmit = handleSubmit(async (values) => {
    const body = { value: values.value, rank: Number(values.rank) }
    try {
      if (option) {
        await update.mutateAsync(body)
      } else {
        await create.mutateAsync(body)
      }
      toast.success("Option saved")
      handleSuccess(`/settings/product-attributes/${attribute.id}`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't save option")
    }
  })

  return (
    <form noValidate onSubmit={onSubmit} className="flex h-full flex-col">
      <RouteDrawer.Header>
        <RouteDrawer.Title>{option ? "Edit option" : "Add option"}</RouteDrawer.Title>
      </RouteDrawer.Header>
      <RouteDrawer.Body className="flex flex-col gap-y-6 overflow-y-auto">
        <Field label="Value" error={errors.value?.message} required>
          <Input {...register("value")} />
        </Field>
        <Field label="Rank" error={errors.rank?.message}>
          <Input type="number" min={0} step={1} {...register("rank")} />
        </Field>
      </RouteDrawer.Body>
      <RouteDrawer.Footer>
        <div className="flex items-center justify-end gap-x-2">
          <RouteDrawer.Close asChild>
            <Button size="small" variant="secondary" type="button">
              Cancel
            </Button>
          </RouteDrawer.Close>
          <Button size="small" type="submit" isLoading={create.isPending || update.isPending}>
            Save
          </Button>
        </div>
      </RouteDrawer.Footer>
    </form>
  )
}

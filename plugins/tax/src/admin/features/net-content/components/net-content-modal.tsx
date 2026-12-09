import { standardSchemaResolver } from "@hookform/resolvers/standard-schema"
import { RouteFocusModal, useRouteModal } from "@medusajs/dashboard/components"
import { Button, Heading, Input, Select, Text, toast } from "@medusajs/ui"
import { Field } from "@waylo-commerce/admin-ui"
import { type Control, Controller, useForm } from "react-hook-form"
import { useDeleteNetContent, useSaveNetContent, useVariantNetContent } from "../queries"
import {
  isEmpty,
  NetContentFormSchema,
  type NetContentFormValues,
  toFormValues,
  toNetContentBody,
} from "../schemas/net-content-form.schema"
import type { VariantMeasure } from "../types"

export const NetContentModal = ({ productId, variantId }: { productId: string; variantId: string }) => {
  const { data, isPending, isError } = useVariantNetContent(variantId)

  return (
    <RouteFocusModal prev={`/products/${productId}/variants/${variantId}`}>
      {isError ? (
        <RouteFocusModal.Body className="px-6 py-16">
          <Text className="text-ui-fg-error">Couldn't load net content.</Text>
        </RouteFocusModal.Body>
      ) : isPending ? null : (
        <NetContentForm variantId={variantId} measure={data.variant_measure} />
      )}
    </RouteFocusModal>
  )
}

const UnitSelect = ({
  control,
  name,
  units,
}: {
  control: Control<NetContentFormValues>
  name: "weight_unit" | "volume_unit"
  units: { value: string; label: string }[]
}) => (
  <Controller
    control={control}
    name={name}
    render={({ field }) => (
      <Select value={field.value} onValueChange={field.onChange}>
        <Select.Trigger aria-label="Unit" className="w-24">
          <Select.Value />
        </Select.Trigger>
        <Select.Content>
          {units.map((unit) => (
            <Select.Item key={unit.value} value={unit.value}>
              {unit.label}
            </Select.Item>
          ))}
        </Select.Content>
      </Select>
    )}
  />
)

const NetContentForm = ({ variantId, measure }: { variantId: string; measure: VariantMeasure | null }) => {
  const { handleSuccess } = useRouteModal()
  const save = useSaveNetContent(variantId)
  const remove = useDeleteNetContent(variantId)
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<NetContentFormValues>({
    resolver: standardSchemaResolver(NetContentFormSchema),
    defaultValues: toFormValues(measure),
  })

  const onSubmit = handleSubmit(async (values) => {
    if (isEmpty(values) && !measure) {
      setError("weight", { message: "Enter a weight, a volume or both" })
      return
    }
    try {
      if (isEmpty(values)) {
        await remove.mutateAsync()
        toast.success("Net content removed")
      } else {
        await save.mutateAsync(toNetContentBody(values))
        toast.success("Net content saved")
      }
      handleSuccess()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't save net content")
    }
  })

  return (
    <form noValidate onSubmit={onSubmit} className="flex h-full flex-col overflow-hidden">
      <RouteFocusModal.Header />
      <RouteFocusModal.Body className="flex flex-1 justify-center overflow-y-auto px-6 py-16">
        <div className="flex w-full max-w-[560px] flex-col gap-y-6">
          <div>
            <RouteFocusModal.Title asChild>
              <Heading level="h1">Net content</Heading>
            </RouteFocusModal.Title>
            <RouteFocusModal.Description asChild>
              <Text size="small" className="text-ui-fg-subtle">
                The net weight and volume of one unit.
              </Text>
            </RouteFocusModal.Description>
          </div>
          <Field label="Net weight" htmlFor="weight" error={errors.weight?.message}>
            <div className="flex gap-x-2">
              <Input id="weight" type="number" min={0} step="any" placeholder="200" {...register("weight")} />
              <UnitSelect
                control={control}
                name="weight_unit"
                units={[
                  { value: "g", label: "g" },
                  { value: "kg", label: "kg" },
                ]}
              />
            </div>
          </Field>
          <Field label="Net volume" htmlFor="volume" error={errors.volume?.message}>
            <div className="flex gap-x-2">
              <Input id="volume" type="number" min={0} step="any" placeholder="330" {...register("volume")} />
              <UnitSelect
                control={control}
                name="volume_unit"
                units={[
                  { value: "ml", label: "ml" },
                  { value: "l", label: "L" },
                ]}
              />
            </div>
          </Field>
        </div>
      </RouteFocusModal.Body>
      <RouteFocusModal.Footer>
        <div className="flex items-center justify-end gap-x-2">
          <RouteFocusModal.Close asChild>
            <Button size="small" variant="secondary" type="button">
              Cancel
            </Button>
          </RouteFocusModal.Close>
          <Button size="small" type="submit" isLoading={save.isPending || remove.isPending}>
            Save
          </Button>
        </div>
      </RouteFocusModal.Footer>
    </form>
  )
}

import { standardSchemaResolver } from "@hookform/resolvers/standard-schema"
import { RouteDrawer, useRouteModal } from "@medusajs/dashboard/components"
import { Button, Input, Textarea, toast } from "@medusajs/ui"
import { Dropzone, Field } from "@waylo-commerce/admin-ui"
import { useForm } from "react-hook-form"
import { useUpdateInvoiceSettings, useUploadInvoiceLogo } from "../mutations"
import {
  InvoiceSettingsFormSchema,
  toFormValues,
  toInvoiceSettingsBody,
  type InvoiceSettingsFormValues,
} from "../schemas/invoice-settings-form.schema"
import type { InvoiceSettings } from "../types"

const LOGO_TYPES = { "image/png": [".png"], "image/jpeg": [".jpg", ".jpeg"] }
const LOGO_MAX_SIZE = 2 * 1024 * 1024

export const InvoiceSettingsDrawer = ({ settings }: { settings: InvoiceSettings }) => {
  const { handleSuccess } = useRouteModal()
  const save = useUpdateInvoiceSettings()
  const upload = useUploadInvoiceLogo()
  const form = useForm<InvoiceSettingsFormValues>({
    resolver: standardSchemaResolver(InvoiceSettingsFormSchema),
    defaultValues: toFormValues(settings),
  })
  const {
    register,
    setValue,
    watch,
    formState: { errors },
  } = form
  const logoUrl = watch("logo_url")

  const onLogoSelected = async ([file]: File[]) => {
    if (!file) {
      return
    }
    try {
      const uploaded = await upload.mutateAsync(file)
      setValue("logo_file_id", uploaded.id, { shouldDirty: true })
      setValue("logo_url", uploaded.url, { shouldDirty: true })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't upload logo")
    }
  }

  const onLogoRemoved = () => {
    setValue("logo_file_id", null, { shouldDirty: true })
    setValue("logo_url", null, { shouldDirty: true })
  }

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await save.mutateAsync(toInvoiceSettingsBody(values, settings))
      toast.success("Invoice settings saved")
      handleSuccess()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't save invoice settings")
    }
  })

  return (
    <form noValidate onSubmit={onSubmit} className="flex h-full flex-col">
      <RouteDrawer.Header>
        <RouteDrawer.Title>Edit invoice settings</RouteDrawer.Title>
      </RouteDrawer.Header>
      <RouteDrawer.Body className="flex flex-col gap-y-4 overflow-y-auto">
        <Field label="Company name" htmlFor="company_name" optional error={errors.company_name?.message}>
          <Input id="company_name" {...register("company_name")} />
        </Field>
        <Field label="Address" htmlFor="address" optional error={errors.address?.message}>
          <Textarea id="address" rows={4} {...register("address")} />
        </Field>
        <Field label="Tax ID" htmlFor="tax_id" optional error={errors.tax_id?.message}>
          <Input id="tax_id" {...register("tax_id")} />
        </Field>
        <Field label="Email" htmlFor="email" optional error={errors.email?.message}>
          <Input id="email" type="email" {...register("email")} />
        </Field>
        <Field label="Phone" htmlFor="phone" optional error={errors.phone?.message}>
          <Input id="phone" {...register("phone")} />
        </Field>
        <Field label="Logo" optional>
          <Dropzone
            value={logoUrl}
            onFilesSelected={onLogoSelected}
            onRemove={onLogoRemoved}
            accept={LOGO_TYPES}
            maxSize={LOGO_MAX_SIZE}
            disabled={upload.isPending}
            emptyTitle="Drag and drop an image"
            emptyDescription="PNG or JPEG, up to 2 MB"
          />
        </Field>
        <Field label="Number prefix" htmlFor="number_prefix" optional error={errors.number_prefix?.message}>
          <Input id="number_prefix" {...register("number_prefix")} />
        </Field>
        <Field
          label="Next number"
          htmlFor="next_number"
          description="Can only go up."
          error={errors.next_number?.message}
        >
          <Input id="next_number" type="number" min={1} {...register("next_number", { valueAsNumber: true })} />
        </Field>
        <Field label="Notes" htmlFor="notes" optional error={errors.notes?.message}>
          <Textarea id="notes" rows={4} {...register("notes")} />
        </Field>
      </RouteDrawer.Body>
      <RouteDrawer.Footer>
        <RouteDrawer.Close asChild>
          <Button size="small" variant="secondary" type="button">
            Cancel
          </Button>
        </RouteDrawer.Close>
        <Button size="small" type="submit" isLoading={save.isPending} disabled={upload.isPending}>
          Save
        </Button>
      </RouteDrawer.Footer>
    </form>
  )
}

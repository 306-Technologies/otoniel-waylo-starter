import { standardSchemaResolver } from "@hookform/resolvers/standard-schema"
import { RouteFocusModal, useRouteModal } from "@medusajs/dashboard/components"
import { ArrowLeft } from "@medusajs/icons"
import { Button, Checkbox, Heading, Input, Label, ProgressTabs, Select, Text, toast } from "@medusajs/ui"
import { Field } from "@waylo-commerce/admin-ui"
import { useEffect, useState } from "react"
import { Controller, FormProvider, useForm } from "react-hook-form"
import { useCreateImport } from "../mutations"
import { guideById } from "../platforms"
import { useImportFormats, useImportSettingsOptions, useLastMapping } from "../queries"
import { NewImportFormSchema, type NewImportFormValues } from "../schemas/new-import.schema"
import type { ImportPlatform } from "../types"
import { DownloadTemplateButton } from "./download-template-button"
import { FileDrop } from "./file-drop"
import { PlatformGuideSteps } from "./platform-guide"
import { PlatformLogo } from "./platform-logo"
import { PlatformPicker } from "./platform-picker"

type Step = "platform" | "upload"

export const NewImportModal = () => (
  <RouteFocusModal prev="/imports">
    <NewImportForm />
  </RouteFocusModal>
)

const NewImportForm = () => {
  const { handleSuccess } = useRouteModal()
  const [step, setStep] = useState<Step>("platform")
  const { data: formats } = useImportFormats()
  const { data: options } = useImportSettingsOptions()
  const { mutateAsync, isPending } = useCreateImport()
  const form = useForm<NewImportFormValues>({
    resolver: standardSchemaResolver(NewImportFormSchema),
    defaultValues: {
      source: "",
      currency_code: "",
      sales_channel_id: "",
      stock_location_id: "",
      image_base_url: "",
      reuse_mapping: true,
    },
  })
  const guide = guideById(form.watch("source"))
  const platform = guide?.platform ?? null
  const { data: lastImport } = useLastMapping(platform)
  const available = (formats?.formats ?? []).map((format): ImportPlatform => format.platform)

  // Pre-fill the store's default currency, its only sales channel and its only stock location.
  useEffect(() => {
    if (!options) {
      return
    }
    const fill = (name: "currency_code" | "sales_channel_id" | "stock_location_id", value: string | undefined) => {
      if (value && !form.getValues(name)) {
        form.setValue(name, value)
      }
    }
    fill("currency_code", options.currencies.find((currency) => currency.is_default)?.currency_code)
    fill("sales_channel_id", options.salesChannels.length === 1 ? options.salesChannels[0].id : undefined)
    fill("stock_location_id", options.stockLocations.length === 1 ? options.stockLocations[0].id : undefined)
  }, [options, form])

  const onSubmit = form.handleSubmit(async (values) => {
    if (!platform) {
      return
    }
    try {
      const { import: created } = await mutateAsync({
        file: values.file,
        platform,
        currency_code: values.currency_code,
        sales_channel_id: values.sales_channel_id,
        stock_location_id: values.stock_location_id || undefined,
        image_base_url: values.image_base_url || undefined,
        mapping: values.reuse_mapping && lastImport ? lastImport.mapping : undefined,
      })
      toast.success(
        created.status === "mapping"
          ? "File uploaded. Map the required fields."
          : "File uploaded",
      )
      handleSuccess(`/imports/${created.id}`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't upload the file")
    }
  })

  const errors = form.formState.errors

  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={onSubmit} className="flex h-full flex-col">
        <ProgressTabs value={step} onValueChange={(value) => setStep(value === "upload" && platform ? "upload" : "platform")} className="flex h-full flex-col">
          <RouteFocusModal.Header>
            {/* Cancels the header's py-2 so the 52px tabs sit flush, as in Medusa's own create modals. */}
            <div className="-my-2 w-full border-l">
              <ProgressTabs.List className="flex w-full items-center">
                <ProgressTabs.Trigger value="platform" status={platform ? "completed" : "in-progress"}>
                  Platform
                </ProgressTabs.Trigger>
                <ProgressTabs.Trigger value="upload" disabled={!platform} status={step === "upload" ? "in-progress" : "not-started"}>
                  Settings and file
                </ProgressTabs.Trigger>
              </ProgressTabs.List>
            </div>
          </RouteFocusModal.Header>
          <RouteFocusModal.Body className="flex flex-1 justify-center overflow-y-auto py-16">
            <ProgressTabs.Content value="platform" className="w-full max-w-2xl">
              <div className="flex flex-col gap-y-8">
                <div>
                  <RouteFocusModal.Title asChild>
                    <Heading level="h1">Import products</Heading>
                  </RouteFocusModal.Title>
                  <RouteFocusModal.Description asChild>
                    <Text size="small" className="text-ui-fg-subtle">
                      Choose the platform your products come from.
                    </Text>
                  </RouteFocusModal.Description>
                </div>
                <Controller
                  control={form.control}
                  name="source"
                  render={({ field }) => (
                    <PlatformPicker value={field.value ?? null} available={available} onChange={field.onChange} />
                  )}
                />
                {guide && (
                  <div className="flex flex-col gap-y-4 rounded-lg border border-ui-border-base p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-x-3">
                        <PlatformLogo id={guide.id} className="size-8" />
                        <Text size="small" weight="plus">
                          How to export from {guide.label}
                        </Text>
                      </div>
                      {guide.platform === "waylo" && <DownloadTemplateButton />}
                    </div>
                    <PlatformGuideSteps guide={guide} />
                  </div>
                )}
              </div>
            </ProgressTabs.Content>
            <ProgressTabs.Content value="upload" className="w-full max-w-2xl">
              <div className="flex flex-col gap-y-6">
                <Heading level="h2">Settings and file</Heading>
                <Field
                  label="Price currency"
                  htmlFor="currency_code"
                  error={errors.currency_code?.message}
                  required
                >
                  <Controller
                    control={form.control}
                    name="currency_code"
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <Select.Trigger id="currency_code">
                          <Select.Value placeholder="Choose a currency" />
                        </Select.Trigger>
                        <Select.Content>
                          {(options?.currencies ?? []).map(({ currency_code }) => (
                            <Select.Item key={currency_code} value={currency_code}>
                              {currency_code.toUpperCase()}
                            </Select.Item>
                          ))}
                        </Select.Content>
                      </Select>
                    )}
                  />
                </Field>
                <Field
                  label="Sales channel"
                  htmlFor="sales_channel_id"
                  error={errors.sales_channel_id?.message}
                  required
                >
                  <Controller
                    control={form.control}
                    name="sales_channel_id"
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <Select.Trigger id="sales_channel_id">
                          <Select.Value placeholder="Choose a sales channel" />
                        </Select.Trigger>
                        <Select.Content>
                          {(options?.salesChannels ?? []).map((channel) => (
                            <Select.Item key={channel.id} value={channel.id}>
                              {channel.name}
                            </Select.Item>
                          ))}
                        </Select.Content>
                      </Select>
                    )}
                  />
                </Field>
                <Field
                  label="Stock location"
                  htmlFor="stock_location_id"
                  optional
                >
                  <Controller
                    control={form.control}
                    name="stock_location_id"
                    render={({ field }) => (
                      <Select value={field.value || "none"} onValueChange={(value) => field.onChange(value === "none" ? "" : value)}>
                        <Select.Trigger id="stock_location_id">
                          <Select.Value />
                        </Select.Trigger>
                        <Select.Content>
                          <Select.Item value="none">Don't import stock</Select.Item>
                          {(options?.stockLocations ?? []).map((location) => (
                            <Select.Item key={location.id} value={location.id}>
                              {location.name}
                            </Select.Item>
                          ))}
                        </Select.Content>
                      </Select>
                    )}
                  />
                </Field>
                {(guide?.imagePaths || guide?.platform === "waylo") && (
                  <Field
                    label="Image base URL"
                    htmlFor="image_base_url"
                    description={`For relative image paths${guide.imagePaths ? `, e.g. ${guide.imagePaths}` : ""}`}
                    error={errors.image_base_url?.message}
                    optional
                  >
                    <Input id="image_base_url" placeholder="https://" {...form.register("image_base_url")} />
                  </Field>
                )}
                <Field label="Export file" error={errors.file?.message} required>
                  <Controller
                    control={form.control}
                    name="file"
                    render={({ field }) => (
                      <FileDrop value={field.value ?? null} onChange={field.onChange} invalid={Boolean(errors.file)} />
                    )}
                  />
                </Field>
                {lastImport && (
                  <Controller
                    control={form.control}
                    name="reuse_mapping"
                    render={({ field }) => (
                      <div className="flex items-start gap-x-3">
                        <Checkbox id="reuse_mapping" checked={field.value} onCheckedChange={(checked) => field.onChange(checked === true)} />
                        <Label htmlFor="reuse_mapping" size="small" weight="plus">
                          Reuse the column mapping from {lastImport.filename}
                        </Label>
                      </div>
                    )}
                  />
                )}
              </div>
            </ProgressTabs.Content>
          </RouteFocusModal.Body>
          <RouteFocusModal.Footer>
            <div className="flex items-center justify-end gap-x-2">
              {step === "upload" ? (
                <>
                  <Button type="button" size="small" variant="secondary" onClick={() => setStep("platform")}>
                    <ArrowLeft />
                    Back
                  </Button>
                  <Button type="submit" size="small" isLoading={isPending}>
                    Upload and preview
                  </Button>
                </>
              ) : (
                <>
                  <RouteFocusModal.Close asChild>
                    <Button type="button" size="small" variant="secondary">
                      Cancel
                    </Button>
                  </RouteFocusModal.Close>
                  <Button type="button" size="small" disabled={!platform} onClick={() => setStep("upload")}>
                    Continue
                  </Button>
                </>
              )}
            </div>
          </RouteFocusModal.Footer>
        </ProgressTabs>
      </form>
    </FormProvider>
  )
}

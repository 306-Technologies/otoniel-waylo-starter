import { standardSchemaResolver } from "@hookform/resolvers/standard-schema"
import { RouteFocusModal, useRouteModal } from "@medusajs/dashboard/components"
import { Button, Heading, Select, Text, toast } from "@medusajs/ui"
import { useEffect } from "react"
import { Controller, FormProvider, useForm } from "react-hook-form"
import { useCreateCompany } from "../mutations"
import { useStoreCurrencies } from "../queries"
import {
  CreateCompanyFormSchema,
  toCompanyBody,
  type CreateCompanyFormValues,
} from "../schemas/company-form.schema"
import { CompanyFormFields } from "./company-form-fields"
import { Field } from "@waylo-commerce/admin-ui"

const EMPTY: CreateCompanyFormValues = {
  name: "",
  email: "",
  phone: "",
  tax_id: "",
  currency_code: "",
  status: "active",
}

export const CompanyCreateModal = () => (
  <RouteFocusModal>
    <CompanyCreateForm />
  </RouteFocusModal>
)

const CompanyCreateForm = () => {
  const { handleSuccess } = useRouteModal()
  const { data: currencies = [] } = useStoreCurrencies()
  const { mutateAsync, isPending } = useCreateCompany()
  const form = useForm<CreateCompanyFormValues>({
    resolver: standardSchemaResolver(CreateCompanyFormSchema),
    defaultValues: EMPTY,
  })
  const defaultCurrency = currencies.find((c) => c.is_default)?.currency_code

  // Fill the store's default currency once it is known, if none is chosen.
  useEffect(() => {
    if (defaultCurrency && !form.getValues("currency_code")) {
      form.setValue("currency_code", defaultCurrency)
    }
  }, [defaultCurrency, form])

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const { company } = await mutateAsync({
        ...toCompanyBody(values),
        status: values.status,
      })
      toast.success("Company created")
      handleSuccess(`/companies/${company.id}`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't create the company")
    }
  })

  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={onSubmit} className="flex h-full flex-col">
        <RouteFocusModal.Header>
          <Button size="small" type="submit" isLoading={isPending}>
            Create
          </Button>
        </RouteFocusModal.Header>
        <RouteFocusModal.Body className="flex flex-1 justify-center overflow-y-auto py-16">
          <div className="flex w-full max-w-[560px] flex-col gap-y-8">
            <div>
              <RouteFocusModal.Title asChild>
                <Heading level="h1">Create company</Heading>
              </RouteFocusModal.Title>
              <RouteFocusModal.Description asChild>
                <Text size="small" className="text-ui-fg-subtle">
                  Add a business that buys from your store.
                </Text>
              </RouteFocusModal.Description>
            </div>
            <CompanyFormFields />
            <Field label="Status" htmlFor="status">
              <Controller
                control={form.control}
                name="status"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <Select.Trigger id="status">
                      <Select.Value />
                    </Select.Trigger>
                    <Select.Content>
                      <Select.Item value="active">Active</Select.Item>
                      <Select.Item value="pending">Pending approval</Select.Item>
                    </Select.Content>
                  </Select>
                )}
              />
            </Field>
          </div>
        </RouteFocusModal.Body>
      </form>
    </FormProvider>
  )
}

import { standardSchemaResolver } from "@hookform/resolvers/standard-schema"
import { RouteDrawer, useRouteModal } from "@medusajs/dashboard/components"
import { Button, toast } from "@medusajs/ui"
import { FormProvider, useForm } from "react-hook-form"
import { useUpdateCompany } from "../mutations"
import {
  CompanyFormSchema,
  toCompanyBody,
  type CompanyFormValues,
} from "../schemas/company-form.schema"
import type { AdminCompany } from "../types"
import { CompanyFormFields } from "./company-form-fields"

export const CompanyEditDrawer = ({ company }: { company: AdminCompany }) => {
  const { handleSuccess } = useRouteModal()
  const { mutateAsync, isPending } = useUpdateCompany(company.id)
  const form = useForm<CompanyFormValues>({
    resolver: standardSchemaResolver(CompanyFormSchema),
    defaultValues: {
      name: company.name,
      email: company.email,
      phone: company.phone ?? "",
      tax_id: company.tax_id ?? "",
      currency_code: company.currency_code,
    },
  })

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await mutateAsync(toCompanyBody(values))
      toast.success("Company saved")
      handleSuccess()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't update the company")
    }
  })

  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={onSubmit} className="flex h-full flex-col">
        <RouteDrawer.Header>
          <RouteDrawer.Title>Edit company</RouteDrawer.Title>
        </RouteDrawer.Header>
        <RouteDrawer.Body className="overflow-y-auto">
          <CompanyFormFields />
        </RouteDrawer.Body>
        <RouteDrawer.Footer>
          <RouteDrawer.Close asChild>
            <Button size="small" variant="secondary" type="button">
              Cancel
            </Button>
          </RouteDrawer.Close>
          <Button size="small" type="submit" isLoading={isPending}>
            Save
          </Button>
        </RouteDrawer.Footer>
      </form>
    </FormProvider>
  )
}

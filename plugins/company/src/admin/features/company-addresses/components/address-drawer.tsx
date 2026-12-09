import { standardSchemaResolver } from "@hookform/resolvers/standard-schema"
import { RouteDrawer, useRouteModal } from "@medusajs/dashboard/components"
import { Button, Drawer, Input, Select, toast } from "@medusajs/ui"
import { Controller, useForm, useWatch } from "react-hook-form"
import { Field, SwitchBox } from "@waylo-commerce/admin-ui"
import { useCreateCompanyAddress, useUpdateCompanyAddress } from "../mutations"
import {
  AddressFormSchema,
  toAddressBody,
  type AddressFormValues,
} from "../schemas/address-form.schema"
import type { CompanyAddress } from "../types"

const EMPTY: AddressFormValues = {
  type: "shipping",
  is_default: false,
  first_name: "",
  last_name: "",
  company: "",
  address_1: "",
  address_2: "",
  city: "",
  province: "",
  postal_code: "",
  country_code: "",
  phone: "",
}

function toFormValues(address: CompanyAddress): AddressFormValues {
  return {
    type: address.type,
    is_default: address.is_default,
    first_name: address.first_name ?? "",
    last_name: address.last_name ?? "",
    company: address.company ?? "",
    address_1: address.address_1 ?? "",
    address_2: address.address_2 ?? "",
    city: address.city ?? "",
    province: address.province ?? "",
    postal_code: address.postal_code ?? "",
    country_code: (address.country_code ?? "").toUpperCase(),
    phone: address.phone ?? "",
  }
}

// Adds an address, or edits `address` when given.
export const AddressDrawer = ({
  companyId,
  address,
  open,
  onOpenChange,
}: {
  companyId: string
  address?: CompanyAddress
  open: boolean
  onOpenChange: (open: boolean) => void
}) => {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <Drawer.Content>
        {open && (
          <AddressForm
            companyId={companyId}
            address={address}
            onSuccess={() => onOpenChange(false)}
          />
        )}
      </Drawer.Content>
    </Drawer>
  )
}

export const AddAddressDrawer = ({ companyId }: { companyId: string }) => (
  <RouteDrawer prev={`/companies/${companyId}`}>
    <AddAddressForm companyId={companyId} />
  </RouteDrawer>
)

const AddAddressForm = ({ companyId }: { companyId: string }) => {
  const { handleSuccess } = useRouteModal()
  return <AddressForm companyId={companyId} onSuccess={() => handleSuccess()} />
}

const AddressForm = ({
  companyId,
  address,
  onSuccess,
}: {
  companyId: string
  address?: CompanyAddress
  onSuccess: () => void
}) => {
  const create = useCreateCompanyAddress(companyId)
  const update = useUpdateCompanyAddress(companyId)
  const form = useForm<AddressFormValues>({
    resolver: standardSchemaResolver(AddressFormSchema),
    defaultValues: address ? toFormValues(address) : EMPTY,
  })
  const {
    register,
    control,
    formState: { errors },
  } = form
  const type = useWatch({ control, name: "type" })

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      if (address) {
        await update.mutateAsync({ id: address.id, body: toAddressBody(values) })
      } else {
        await create.mutateAsync(toAddressBody(values))
      }
      toast.success("Address saved")
      onSuccess()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't save the address")
    }
  })

  const text = (name: keyof AddressFormValues, label: string, optional = false) => (
    <Field label={label} htmlFor={name} optional={optional} error={errors[name]?.message}>
      <Input id={name} {...register(name)} />
    </Field>
  )

  return (
    <form noValidate onSubmit={onSubmit} className="flex h-full flex-col">
      <Drawer.Header>
        <Drawer.Title>{address ? "Edit address" : "Add address"}</Drawer.Title>
      </Drawer.Header>
      <Drawer.Body className="flex flex-col gap-y-4 overflow-y-auto">
        <Field label="Type" htmlFor="type">
          <Controller
            control={control}
            name="type"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <Select.Trigger id="type">
                  <Select.Value />
                </Select.Trigger>
                <Select.Content>
                  <Select.Item value="shipping">Shipping</Select.Item>
                  <Select.Item value="billing">Billing</Select.Item>
                </Select.Content>
              </Select>
            )}
          />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          {text("first_name", "First name", true)}
          {text("last_name", "Last name", true)}
        </div>
        {text("company", "Company on label", true)}
        {text("address_1", "Address")}
        {text("address_2", "Apartment, suite, etc.", true)}
        <div className="grid grid-cols-2 gap-4">
          {text("city", "City")}
          {text("postal_code", "Postal code", true)}
        </div>
        <div className="grid grid-cols-2 gap-4">
          {text("province", "State or province", true)}
          {text("country_code", "Country code")}
        </div>
        {text("phone", "Phone", true)}
        <Controller
          control={control}
          name="is_default"
          render={({ field }) => (
            <SwitchBox
              id="is_default"
              label="Default address"
              description={`Set this as the default ${type} address.`}
              checked={field.value}
              onCheckedChange={field.onChange}
            />
          )}
        />
      </Drawer.Body>
      <Drawer.Footer>
        <Drawer.Close asChild>
          <Button size="small" variant="secondary" type="button">
            Cancel
          </Button>
        </Drawer.Close>
        <Button size="small" type="submit" isLoading={create.isPending || update.isPending}>
          Save
        </Button>
      </Drawer.Footer>
    </form>
  )
}

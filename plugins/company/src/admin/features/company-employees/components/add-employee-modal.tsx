import { RouteFocusModal, useRouteModal } from "@medusajs/dashboard/components"
import type { HttpTypes } from "@medusajs/framework/types"
import { Button, Heading, Label, Select, Text, toast } from "@medusajs/ui"
import { PersonCell, SearchCombobox } from "@waylo-commerce/admin-ui"
import { useState } from "react"
import { useAddEmployee } from "../mutations"
import { useCustomerSearch } from "../queries"
import { ROLES } from "../roles"
import type { CompanyRole } from "../types"

const COMPANY_DEFAULT = "company_default"

// Adds an existing customer to the company. New buyers sign up from the
// storefront, or the merchant creates the customer first in Customers.
export const AddEmployeeModal = ({ companyId }: { companyId: string }) => (
  <RouteFocusModal prev={`/companies/${companyId}`}>
    <AddEmployeeForm companyId={companyId} />
  </RouteFocusModal>
)

const AddEmployeeForm = ({ companyId }: { companyId: string }) => {
  const { handleSuccess } = useRouteModal()
  const [query, setQuery] = useState("")
  const [customer, setCustomer] = useState<HttpTypes.AdminCustomer | null>(null)
  const [role, setRole] = useState<string>(COMPANY_DEFAULT)
  const { data, isFetching, isError, refetch } = useCustomerSearch(query)
  const add = useAddEmployee(companyId)

  const save = async () => {
    if (!customer) {
      return
    }

    const chosenRole = ROLES.find((r) => r.value === role)?.value
    try {
      await add.mutateAsync({
        customer_id: customer.id,
        ...(chosenRole ? { role: chosenRole satisfies CompanyRole } : {}),
      })
      toast.success("Employee added")
      handleSuccess()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't add the employee")
    }
  }

  const customers = data?.customers ?? []

  return (
    <>
      <RouteFocusModal.Header />
      <RouteFocusModal.Body className="flex flex-1 justify-center overflow-y-auto px-6 py-16">
        <div className="flex w-full max-w-[560px] flex-col gap-y-6">
          <div>
            <RouteFocusModal.Title asChild>
              <Heading level="h1">Add employee</Heading>
            </RouteFocusModal.Title>
            <RouteFocusModal.Description asChild>
              <Text size="small" className="text-ui-fg-subtle">
                Add an existing customer to this company.
              </Text>
            </RouteFocusModal.Description>
          </div>
          <div className="flex flex-col gap-y-2">
            <Label htmlFor="customer-search" size="small" weight="plus">
              Customer
            </Label>
            <SearchCombobox
              id="customer-search"
              placeholder="Search by name or email"
              value={customer}
              onChange={setCustomer}
              onSearchChange={setQuery}
              items={customers}
              getKey={(item) => item.id}
              renderItem={(item) => <PersonCell person={item} showEmail />}
              isLoading={isFetching}
              isError={isError}
              onRetry={() => refetch()}
              emptyMessage="No customers match."
              errorMessage="Couldn't load customers."
            />
          </div>
          <div className="flex flex-col gap-y-2">
            <Label htmlFor="employee-role" size="small" weight="plus">
              Role
            </Label>
            <Select value={role} onValueChange={setRole}>
              <Select.Trigger id="employee-role">
                <Select.Value />
              </Select.Trigger>
              <Select.Content>
                <Select.Item value={COMPANY_DEFAULT}>Company default</Select.Item>
                {ROLES.map((r) => (
                  <Select.Item key={r.value} value={r.value}>
                    {r.label}
                  </Select.Item>
                ))}
              </Select.Content>
            </Select>
          </div>
        </div>
      </RouteFocusModal.Body>
      <RouteFocusModal.Footer>
        <div className="flex items-center justify-end gap-x-2">
          <RouteFocusModal.Close asChild>
            <Button size="small" variant="secondary">
              Cancel
            </Button>
          </RouteFocusModal.Close>
          <Button size="small" onClick={save} disabled={!customer} isLoading={add.isPending}>
            Add
          </Button>
        </div>
      </RouteFocusModal.Footer>
    </>
  )
}

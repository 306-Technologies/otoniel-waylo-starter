import { RouteFocusModal, useRouteModal } from "@medusajs/dashboard/components"
import type { HttpTypes } from "@medusajs/framework/types"
import { Button, Heading, Label, Text, toast } from "@medusajs/ui"
import { PersonCell, SearchCombobox } from "@waylo-commerce/admin-ui"
import { useState } from "react"
import { useAssignSalesRep } from "../mutations"
import { useUserSearch } from "../queries"

type SearchUser = HttpTypes.AdminUser

export const AssignSalesRepModal = ({ companyId }: { companyId: string }) => (
  <RouteFocusModal prev={`/companies/${companyId}`}>
    <AssignSalesRepForm companyId={companyId} />
  </RouteFocusModal>
)

const AssignSalesRepForm = ({ companyId }: { companyId: string }) => {
  const { handleSuccess } = useRouteModal()
  const [query, setQuery] = useState("")
  const [user, setUser] = useState<SearchUser | null>(null)
  const { data, isFetching, isError, refetch } = useUserSearch(query)
  const assign = useAssignSalesRep(companyId)

  const save = async () => {
    if (!user) {
      return
    }

    try {
      await assign.mutateAsync(user.id)
      toast.success("Sales rep assigned")
      handleSuccess()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't assign the sales rep")
    }
  }

  const users = data?.users ?? []

  return (
    <>
      <RouteFocusModal.Header />
      <RouteFocusModal.Body className="flex flex-1 justify-center overflow-y-auto px-6 py-16">
        <div className="flex w-full max-w-[560px] flex-col gap-y-6">
          <div>
            <RouteFocusModal.Title asChild>
              <Heading level="h1">Assign sales rep</Heading>
            </RouteFocusModal.Title>
            <RouteFocusModal.Description asChild>
              <Text size="small" className="text-ui-fg-subtle">
                Choose a team member who manages this company.
              </Text>
            </RouteFocusModal.Description>
          </div>
          <div className="flex flex-col gap-y-2">
            <Label htmlFor="user-search" size="small" weight="plus">
              Team member
            </Label>
            <SearchCombobox
              id="user-search"
              placeholder="Search by name or email"
              value={user}
              onChange={setUser}
              onSearchChange={setQuery}
              items={users}
              getKey={(item) => item.id}
              renderItem={(item) => <PersonCell person={item} showEmail />}
              isLoading={isFetching}
              isError={isError}
              onRetry={() => refetch()}
              emptyMessage="No team members match."
              errorMessage="Couldn't load team members."
            />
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
          <Button size="small" onClick={save} disabled={!user} isLoading={assign.isPending}>
            Assign
          </Button>
        </div>
      </RouteFocusModal.Footer>
    </>
  )
}

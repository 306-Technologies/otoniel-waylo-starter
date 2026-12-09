import { ActionMenu, NoRecords } from "@medusajs/dashboard/components"
import { PageHeader, PersonCell, personName } from "@waylo-commerce/admin-ui"
import { Plus, Trash } from "@medusajs/icons"
import { Container, Text, toast, usePrompt } from "@medusajs/ui"
import { useRemoveSalesRep } from "../mutations"
import { useCompanySalesReps } from "../queries"
import type { SalesRep } from "../types"

const DELETED_USER = "Deleted user"

export const SalesRepsSection = ({ companyId }: { companyId: string }) => {
  const { data, isLoading, isError } = useCompanySalesReps(companyId)
  const remove = useRemoveSalesRep(companyId)
  const prompt = usePrompt()

  const removeSalesRep = async (salesRep: SalesRep) => {
    const confirmed = await prompt({
      title: `Remove ${personName(salesRep.user, DELETED_USER)}?`,
      description:
        "They stop being a sales rep for this company.",
      confirmText: "Remove",
      cancelText: "Cancel",
    })

    if (!confirmed) {
      return
    }

    try {
      await remove.mutateAsync(salesRep.user_id)
      toast.success("Sales rep removed")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't remove the sales rep")
    }
  }

  const salesReps = data?.sales_reps ?? []

  return (
    <Container className="divide-y p-0">
      <PageHeader
        size="small"
        title="Sales reps"
        actions={
          <ActionMenu
            groups={[
              {
                actions: [
                  {
                    icon: <Plus />,
                    label: "Assign sales rep",
                    to: "sales-reps/create",
                  },
                ],
              },
            ]}
          />
        }
      />
      {isLoading && (
        <Text size="small" className="text-ui-fg-subtle px-6 py-4">
          Loading…
        </Text>
      )}
      {isError && (
        <Text size="small" className="text-ui-fg-error px-6 py-4">
          Couldn't load sales reps.
        </Text>
      )}
      {!isLoading && !isError && !salesReps.length && (
        <NoRecords
          title="No sales reps"
          message="There are no sales reps to display."
        />
      )}
      {salesReps.map((salesRep) => (
        <div key={salesRep.id} className="flex items-center justify-between px-6 py-4">
          <PersonCell
            person={salesRep.user}
            to={salesRep.user ? `/settings/users/${salesRep.user.id}` : undefined}
            fallback={DELETED_USER}
            showEmail
          />
          <ActionMenu
            groups={[
              {
                actions: [
                  {
                    icon: <Trash />,
                    label: "Remove",
                    onClick: () => removeSalesRep(salesRep),
                  },
                ],
              },
            ]}
          />
        </div>
      ))}
    </Container>
  )
}

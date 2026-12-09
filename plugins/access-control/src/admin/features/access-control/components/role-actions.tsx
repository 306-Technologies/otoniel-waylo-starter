import { ActionMenu } from "@medusajs/dashboard/components"
import { PencilSquare, Trash } from "@medusajs/icons"
import { toast, usePrompt } from "@medusajs/ui"
import { usersLabel } from "../format"
import { useDeleteAccessRole } from "../mutations"
import type { AccessRole } from "../types"

export const RoleActions = ({ role }: { role: AccessRole }) => {
  const prompt = usePrompt()
  const remove = useDeleteAccessRole()

  const deleteRole = async () => {
    const confirmed = await prompt({
      title: `Delete ${role.name}?`,
      description: role.user_count
        ? `${usersLabel(role.user_count)} this role; anyone left without one gets Viewer access.`
        : "This can't be undone.",
      confirmText: "Delete",
      cancelText: "Cancel",
    })
    if (!confirmed) {
      return
    }
    try {
      await remove.mutateAsync(role.id)
      toast.success("Role deleted")
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Couldn't delete role",
      )
    }
  }

  return (
    <div
      className="flex justify-end"
      onClick={(event) => event.stopPropagation()}
    >
      <ActionMenu
        groups={[
          {
            actions: [
              { icon: <PencilSquare />, label: "Edit", to: `${role.id}/edit` },
              ...(role.is_system
                ? []
                : [{ icon: <Trash />, label: "Delete", onClick: deleteRole }]),
            ],
          },
        ]}
      />
    </div>
  )
}

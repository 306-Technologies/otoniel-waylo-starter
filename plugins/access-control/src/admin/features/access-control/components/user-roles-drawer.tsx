import { RouteDrawer, useRouteModal } from "@medusajs/dashboard/components"
import { Button, Checkbox, Heading, Label, Text, toast } from "@medusajs/ui"
import { useState } from "react"
import { displayName } from "../format"
import { useSetUserAccessRoles } from "../mutations"
import { useAccessRoles } from "../queries"
import type { AccessUser } from "../types"

const LIST_PATH = "/settings/access-control"

const UserRolesForm = ({ user }: { user: AccessUser }) => {
  const { handleSuccess } = useRouteModal()
  const { data } = useAccessRoles()
  const save = useSetUserAccessRoles(user.id)
  const [selected, setSelected] = useState<string[]>(user.role_ids)

  const toggle = (roleId: string, checked: boolean) =>
    setSelected((current) =>
      checked ? [...current, roleId] : current.filter((id) => id !== roleId)
    )

  const submit = async () => {
    try {
      await save.mutateAsync(selected)
      toast.success("Roles saved")
      handleSuccess(LIST_PATH)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't save roles")
    }
  }

  return (
    <>
      <RouteDrawer.Body className="flex flex-col gap-y-3 overflow-y-auto">
        {(data?.access_roles ?? []).map((role) => (
          <div
            key={role.id}
            className="shadow-elevation-card-rest bg-ui-bg-component flex items-start gap-x-3 rounded-lg px-4 py-3"
          >
            <Checkbox
              id={`role-${role.id}`}
              checked={selected.includes(role.id)}
              onCheckedChange={(checked) => toggle(role.id, checked === true)}
            />
            <div className="flex flex-col">
              <Label htmlFor={`role-${role.id}`} size="small" weight="plus">
                {role.name}
              </Label>
              {role.description && (
                <Text size="xsmall" className="text-ui-fg-subtle">
                  {role.description}
                </Text>
              )}
            </div>
          </div>
        ))}
        {!selected.length && (
          <Text size="xsmall" className="text-ui-fg-muted">
            Without a role, this user gets Viewer access.
          </Text>
        )}
      </RouteDrawer.Body>
      <RouteDrawer.Footer>
        <div className="flex items-center justify-end gap-x-2">
          <RouteDrawer.Close asChild>
            <Button size="small" variant="secondary">
              Cancel
            </Button>
          </RouteDrawer.Close>
          <Button size="small" onClick={submit} isLoading={save.isPending}>
            Save
          </Button>
        </div>
      </RouteDrawer.Footer>
    </>
  )
}

export const UserRolesDrawer = ({ user }: { user?: AccessUser }) => (
  <RouteDrawer prev={LIST_PATH}>
    <RouteDrawer.Header>
      <RouteDrawer.Title asChild>
        <Heading>{user ? `Roles for ${displayName(user)}` : "Roles"}</Heading>
      </RouteDrawer.Title>
      <RouteDrawer.Description asChild>
        <span className="sr-only">Choose this user's roles</span>
      </RouteDrawer.Description>
    </RouteDrawer.Header>
    {user && <UserRolesForm user={user} />}
  </RouteDrawer>
)

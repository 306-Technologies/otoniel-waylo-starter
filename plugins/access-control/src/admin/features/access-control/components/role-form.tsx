import { standardSchemaResolver } from "@hookform/resolvers/standard-schema"
import { RouteFocusModal, useRouteModal } from "@medusajs/dashboard/components"
import { Button, Heading, Input, Text, Textarea, toast } from "@medusajs/ui"
import { Field } from "@waylo-commerce/admin-ui"
import { Controller, FormProvider, useForm } from "react-hook-form"
import { nextRolePermissions } from "../../../../access/permissions"
import { levelsFromPermissions } from "../levels"
import { useCreateAccessRole, useUpdateAccessRole } from "../mutations"
import { useAccessAreas } from "../queries"
import { RoleFormSchema, type RoleFormValues } from "../schemas/role-form.schema"
import type { AccessRole } from "../types"
import { PermissionMatrix } from "./permission-matrix"

const LIST_PATH = "/settings/access-control"

export const RoleForm = ({ role }: { role?: AccessRole }) => {
  const { handleSuccess } = useRouteModal()
  const { data: catalog } = useAccessAreas()
  const create = useCreateAccessRole()
  const update = useUpdateAccessRole(role?.id ?? "")
  const isPending = create.isPending || update.isPending

  const form = useForm<RoleFormValues>({
    resolver: standardSchemaResolver(RoleFormSchema),
    defaultValues: {
      name: role?.name ?? "",
      description: role?.description ?? "",
      levels: levelsFromPermissions(role?.permissions ?? []),
    },
  })
  const {
    register,
    formState: { errors, dirtyFields },
  } = form

  const onSubmit = form.handleSubmit(async (values) => {
    const body = {
      name: values.name,
      description: values.description || null,
      ...(role?.is_super_admin || (role && !dirtyFields.levels)
        ? {}
        : { permissions: nextRolePermissions(role?.permissions ?? [], values.levels) }),
    }
    try {
      if (role) {
        await update.mutateAsync(body)
      } else {
        await create.mutateAsync(body)
      }
      toast.success(role ? "Role saved" : "Role created")
      handleSuccess(LIST_PATH)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't save role")
    }
  })

  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={onSubmit} className="flex h-full flex-col overflow-hidden">
        <RouteFocusModal.Header />
        <RouteFocusModal.Body className="flex flex-1 justify-center overflow-y-auto py-16">
          <div className="flex w-full max-w-[720px] flex-col gap-y-8 px-2">
            <div>
              <RouteFocusModal.Title asChild>
                <Heading level="h1">{role ? `Edit ${role.name}` : "Create role"}</Heading>
              </RouteFocusModal.Title>
              <RouteFocusModal.Description asChild>
                <Text size="small" className="text-ui-fg-subtle">
                  Choose what users with this role can see and change.
                </Text>
              </RouteFocusModal.Description>
            </div>

            <div className="grid grid-cols-1 gap-4">
              <Field label="Name" htmlFor="name" error={errors.name?.message}>
                <Input
                  id="name"
                  placeholder="Warehouse team"
                  disabled={role?.is_system}
                  {...register("name")}
                />
              </Field>
              <Field label="Description" htmlFor="description" optional>
                <Textarea
                  id="description"
                  placeholder="Who this role is for"
                  {...register("description")}
                />
              </Field>
            </div>

            <div className="flex flex-col gap-y-4">
              <div>
                <Heading level="h2">Access</Heading>
                <Text size="small" className="text-ui-fg-subtle">
                  Edit adds creating and changing; full access adds deleting.
                </Text>
              </div>
              {role?.is_super_admin ? (
                <div className="shadow-elevation-card-rest bg-ui-bg-component rounded-lg px-4 py-3">
                  <Text size="small">
                    Super Admins can see and change everything.
                  </Text>
                </div>
              ) : (
                <Controller
                  control={form.control}
                  name="levels"
                  render={({ field }) => (
                    <PermissionMatrix
                      groups={catalog?.groups ?? []}
                      areas={catalog?.areas ?? []}
                      value={field.value}
                      onChange={field.onChange}
                    />
                  )}
                />
              )}
            </div>
          </div>
        </RouteFocusModal.Body>
        <RouteFocusModal.Footer>
          <div className="flex items-center justify-end gap-x-2">
            <RouteFocusModal.Close asChild>
              <Button size="small" variant="secondary" type="button">
                Cancel
              </Button>
            </RouteFocusModal.Close>
            <Button size="small" type="submit" isLoading={isPending}>
              Save
            </Button>
          </div>
        </RouteFocusModal.Footer>
      </form>
    </FormProvider>
  )
}

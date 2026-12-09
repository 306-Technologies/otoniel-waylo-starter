import { Button, Drawer, Heading, Input, Label, Text } from "@medusajs/ui"
import { useForm } from "react-hook-form"

import {
  useViewConfigurationMutations,
  useViewConfigurations,
} from "../hooks/use-view-configurations"
import type {
  CurrentColumns,
  TableConfiguration,
  ViewConfiguration,
} from "../types"

type SaveViewFormData = {
  name: string
}

type SaveViewDialogProps = {
  viewKey: string
  currentColumns: CurrentColumns
  currentConfiguration: TableConfiguration
  /** Renames this view instead of creating a new one. */
  editingView?: ViewConfiguration | null
  onClose: () => void
  onSaved: (view: ViewConfiguration | null) => void
}

export const SaveViewDialog = ({
  viewKey,
  currentColumns,
  currentConfiguration,
  editingView,
  onClose,
  onSaved,
}: SaveViewDialogProps) => {
  const { createView } = useViewConfigurations(viewKey)
  const { updateView } = useViewConfigurationMutations(
    viewKey,
    editingView?.id ?? ""
  )

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SaveViewFormData>({
    defaultValues: { name: editingView?.name ?? "" },
  })

  const onSubmit = async ({ name }: SaveViewFormData) => {
    try {
      // Renaming keeps the view's saved configuration as it is.
      const result = editingView
        ? await updateView.mutateAsync({ name: name.trim() })
        : await createView.mutateAsync({
            name: name.trim(),
            set_active: true,
            configuration: {
              visible_columns: currentColumns.visible,
              column_order: currentColumns.order,
              filters: currentConfiguration.filters,
              sorting: currentConfiguration.sorting,
              search: currentConfiguration.search,
            },
          })

      onSaved(result.view_configuration)
    } catch {
      // The mutation hook already shows an error toast.
    }
  }

  return (
    <Drawer open onOpenChange={(open) => !open && onClose()}>
      <Drawer.Content className="flex flex-col">
        <Drawer.Header>
          <Drawer.Title asChild>
            <Heading>{editingView ? "Edit View Name" : "Save as New View"}</Heading>
          </Drawer.Title>
          <Drawer.Description asChild>
            <Text>
              {editingView
                ? "Change the name of your saved view"
                : "Save your current configuration as a new view"}
            </Text>
          </Drawer.Description>
        </Drawer.Header>
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-1 flex-col">
          <Drawer.Body className="flex-1">
            <div className="flex flex-col gap-y-2">
              <Label htmlFor="view-name" weight="plus">
                View Name
              </Label>
              <Input
                id="view-name"
                type="text"
                placeholder="Enter view name"
                autoFocus
                {...register("name", {
                  validate: (value) =>
                    value.trim().length > 0 || "Name cannot be empty",
                })}
              />
              {errors.name && (
                <Text size="small" className="text-ui-fg-error">
                  {errors.name.message}
                </Text>
              )}
            </div>
          </Drawer.Body>
          <Drawer.Footer>
            <Drawer.Close asChild>
              <Button variant="secondary" size="small" type="button">
                Cancel
              </Button>
            </Drawer.Close>
            <Button size="small" type="submit" isLoading={isSubmitting}>
              {editingView ? "Update" : "Save"}
            </Button>
          </Drawer.Footer>
        </form>
      </Drawer.Content>
    </Drawer>
  )
}

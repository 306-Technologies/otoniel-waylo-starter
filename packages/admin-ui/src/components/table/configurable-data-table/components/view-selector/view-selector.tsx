import { ArrowUturnLeft, PencilSquare, Trash } from "@medusajs/icons"
import {
  Button,
  Drawer,
  IconButton,
  Text,
  Tooltip,
  usePrompt,
} from "@medusajs/ui"
import { useState, type MouseEvent, type ReactNode } from "react"

import { TABLE_LABELS } from "../../constants"
import {
  useViewConfigurationMutations,
  useViewConfigurations,
} from "../../hooks/use-view-configurations"
import type {
  CurrentColumns,
  TableConfiguration,
  ViewConfiguration,
} from "../../types"
import { SaveViewDialog } from "../save-view-dialog"
import { ViewItem } from "./view-item"

type ViewSelectorProps = {
  viewKey: string
  currentColumns: CurrentColumns
  currentConfiguration: TableConfiguration
  open: boolean
  onOpenChange: (open: boolean) => void
}

const { prompts } = TABLE_LABELS

const SectionLabel = ({ children }: { children: ReactNode }) => (
  <Text size="xsmall" weight="plus" className="text-ui-fg-muted px-1">
    {children}
  </Text>
)

const ItemAction = ({
  label,
  onClick,
  children,
}: {
  label: string
  onClick: () => void
  children: ReactNode
}) => (
  <Tooltip content={label}>
    <IconButton
      size="small"
      variant="transparent"
      className="text-ui-fg-muted hover:text-ui-fg-subtle"
      onClick={(event: MouseEvent) => {
        event.stopPropagation()
        onClick()
      }}
    >
      {children}
    </IconButton>
  </Tooltip>
)

/**
 * Drawer listing the default view and saved views. Selecting a view makes it
 * the user's active view, which is stored server side and loads automatically
 * the next time this table opens.
 */
export const ViewSelector = ({
  viewKey,
  currentColumns,
  currentConfiguration,
  open,
  onOpenChange,
}: ViewSelectorProps) => {
  const prompt = usePrompt()
  const { views, activeView, setActiveView } = useViewConfigurations(viewKey)
  const { deleteView } = useViewConfigurationMutations(viewKey, "")

  const [saveDialogOpen, setSaveDialogOpen] = useState(false)
  const [editingView, setEditingView] = useState<ViewConfiguration | null>(null)

  const systemDefaultView = views.find((view) => view.is_system_default)
  const personalViews = views.filter((view) => !view.is_system_default)

  const selectView = async (viewId: string | null) => {
    try {
      await setActiveView.mutateAsync(viewId)
      onOpenChange(false)
    } catch {
      // The mutation hook already shows an error toast.
    }
  }

  const confirmAndDelete = async (
    view: ViewConfiguration,
    copy: { title: string; description: string; confirmText: string; cancelText: string }
  ) => {
    if (await prompt(copy)) {
      await deleteView.mutateAsync(view.id).catch(() => undefined)
    }
  }

  const openSaveDialog = (view: ViewConfiguration | null) => {
    setEditingView(view)
    setSaveDialogOpen(true)
  }

  return (
    <>
      <Drawer open={open} onOpenChange={onOpenChange}>
        <Drawer.Content>
          <Drawer.Header>
            <Drawer.Title>{TABLE_LABELS.views}</Drawer.Title>
          </Drawer.Header>
          <Drawer.Body className="flex flex-col gap-y-4 overflow-y-auto">
            <div className="flex flex-col gap-y-2">
              <SectionLabel>Default</SectionLabel>
              {systemDefaultView ? (
                <ViewItem
                  name={systemDefaultView.name || "Default"}
                  isActive={activeView?.id === systemDefaultView.id}
                  onSelect={() => selectView(systemDefaultView.id)}
                  actions={
                    <ItemAction
                      label="Reset to defaults"
                      onClick={() =>
                        confirmAndDelete(systemDefaultView, prompts.resetDefault)
                      }
                    >
                      <ArrowUturnLeft />
                    </ItemAction>
                  }
                />
              ) : (
                <ViewItem
                  name="Default"
                  isActive={!activeView}
                  onSelect={() => selectView(null)}
                />
              )}
            </div>

            <div className="flex flex-col gap-y-2">
              <SectionLabel>Saved Views</SectionLabel>
              {personalViews.length ? (
                personalViews.map((view) => (
                  <ViewItem
                    key={view.id}
                    name={view.name || "Untitled"}
                    isActive={activeView?.id === view.id}
                    onSelect={() => selectView(view.id)}
                    actions={
                      <div className="flex items-center gap-x-1">
                        <ItemAction label="Edit" onClick={() => openSaveDialog(view)}>
                          <PencilSquare />
                        </ItemAction>
                        <ItemAction
                          label="Delete"
                          onClick={() =>
                            confirmAndDelete(view, {
                              ...prompts.deleteView,
                              description: prompts.deleteView.description(
                                view.name || "Untitled"
                              ),
                            })
                          }
                        >
                          <Trash />
                        </ItemAction>
                      </div>
                    }
                  />
                ))
              ) : (
                <div className="flex items-center justify-center py-8">
                  <Text size="small" className="text-ui-fg-muted">
                    No saved views
                  </Text>
                </div>
              )}
            </div>
          </Drawer.Body>
          <Drawer.Footer>
            <Button
              variant="secondary"
              size="small"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button size="small" onClick={() => openSaveDialog(null)}>
              Save
            </Button>
          </Drawer.Footer>
        </Drawer.Content>
      </Drawer>

      {saveDialogOpen && (
        <SaveViewDialog
          viewKey={viewKey}
          currentColumns={currentColumns}
          currentConfiguration={currentConfiguration}
          editingView={editingView}
          onClose={() => setSaveDialogOpen(false)}
          onSaved={() => setSaveDialogOpen(false)}
        />
      )}
    </>
  )
}

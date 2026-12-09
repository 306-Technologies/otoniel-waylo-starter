import { ChevronDownMini } from "@medusajs/icons"
import { Button, DropdownMenu, usePrompt } from "@medusajs/ui"

import { TABLE_LABELS } from "../constants"

type SaveViewDropdownProps = {
  /** True when the system default (or no view) is active. */
  isDefaultView: boolean
  currentViewName?: string | null
  onSaveAsDefault: () => void
  onUpdateExisting: () => void
  onSaveAsNew: () => void
}

const { saveDropdown, prompts } = TABLE_LABELS

export const SaveViewDropdown = ({
  isDefaultView,
  currentViewName,
  onSaveAsDefault,
  onUpdateExisting,
  onSaveAsNew,
}: SaveViewDropdownProps) => {
  const prompt = usePrompt()

  const handleSaveAsDefault = async () => {
    const confirmed = await prompt({
      title: prompts.updateDefault.title,
      description: prompts.updateDefault.description,
      confirmText: prompts.updateDefault.confirmText,
      cancelText: prompts.updateDefault.cancelText,
    })

    if (confirmed) {
      onSaveAsDefault()
    }
  }

  const handleUpdateExisting = async () => {
    const confirmed = await prompt({
      title: prompts.updateView.title,
      description: prompts.updateView.description(currentViewName ?? ""),
      confirmText: prompts.updateView.confirmText,
      cancelText: prompts.updateView.cancelText,
    })

    if (confirmed) {
      onUpdateExisting()
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenu.Trigger asChild>
        <Button variant="secondary" size="small" type="button">
          {saveDropdown.save}
          <ChevronDownMini />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Content align="end">
        {isDefaultView ? (
          <DropdownMenu.Item onClick={handleSaveAsDefault}>
            {saveDropdown.updateDefaultForEveryone}
          </DropdownMenu.Item>
        ) : (
          <DropdownMenu.Item onClick={handleUpdateExisting}>
            {saveDropdown.updateView}
          </DropdownMenu.Item>
        )}
        <DropdownMenu.Item onClick={onSaveAsNew}>
          {saveDropdown.saveAsNew}
        </DropdownMenu.Item>
      </DropdownMenu.Content>
    </DropdownMenu>
  )
}

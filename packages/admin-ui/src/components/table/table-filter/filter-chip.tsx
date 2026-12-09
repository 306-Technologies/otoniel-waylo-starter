import { XMarkMini } from "@medusajs/icons"
import { Text, clx } from "@medusajs/ui"
import { Popover as RadixPopover } from "radix-ui"
import type { MouseEvent } from "react"
import { useTranslation } from "react-i18next"

export type FilterChipProps = {
  label: string
  value?: string
  hadPreviousValue?: boolean
  onRemove: () => void
}

export const FilterChip = ({
  label,
  value,
  hadPreviousValue,
  onRemove,
}: FilterChipProps) => {
  const { t } = useTranslation()

  const handleRemove = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation()
    onRemove()
  }

  const hasValue = !!(value || hadPreviousValue)

  return (
    <div className="bg-ui-bg-field transition-fg shadow-borders-base text-ui-fg-subtle flex cursor-default select-none items-stretch overflow-hidden rounded-md">
      {!hadPreviousValue && <RadixPopover.Anchor />}
      <div
        className={clx(
          "flex items-center justify-center whitespace-nowrap px-2 py-1",
          { "border-r": hasValue }
        )}
      >
        <Text size="small" weight="plus" leading="compact">
          {label}
        </Text>
      </div>
      <div className="flex w-full items-center overflow-hidden">
        {hasValue && (
          <div className="border-r p-1 px-2">
            <Text
              size="small"
              weight="plus"
              leading="compact"
              className="text-ui-fg-muted"
            >
              {t("general.is", "is")}
            </Text>
          </div>
        )}
        {hasValue && (
          <RadixPopover.Trigger
            asChild
            className="hover:bg-ui-bg-field-hover data-[state=open]:bg-ui-bg-field-hover flex-1 cursor-pointer overflow-hidden border-r p-1 px-2"
          >
            <button type="button" aria-label={`Edit ${label} filter`}>
              <Text
                size="small"
                leading="compact"
                weight="plus"
                className="truncate text-nowrap"
              >
                {value || " "}
              </Text>
            </button>
          </RadixPopover.Trigger>
        )}
      </div>
      {hasValue && (
        <button
          type="button"
          aria-label={`Remove ${label} filter`}
          onClick={handleRemove}
          className={clx(
            "text-ui-fg-muted transition-fg flex items-center justify-center p-1",
            "hover:bg-ui-bg-subtle-hover",
            "active:bg-ui-bg-subtle-pressed active:text-ui-fg-base"
          )}
        >
          <XMarkMini />
        </button>
      )}
    </div>
  )
}

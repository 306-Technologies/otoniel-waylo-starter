import { Label, Switch, Text, clx } from "@medusajs/ui"

export type SwitchBoxProps = {
  id: string
  label: string
  description?: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  disabled?: boolean
  className?: string
}

/** A yes/no setting in a form: label and description on the left, toggle on the right. */
export const SwitchBox = ({
  id,
  label,
  description,
  checked,
  onCheckedChange,
  disabled,
  className,
}: SwitchBoxProps) => (
  <div
    className={clx(
      "flex items-center justify-between gap-x-4 rounded-lg bg-ui-bg-component px-4 py-3 shadow-elevation-card-rest",
      className,
    )}
  >
    <div className="flex flex-col">
      <Label htmlFor={id} size="small" weight="plus">
        {label}
      </Label>
      {description && (
        <Text size="small" className="text-ui-fg-subtle">
          {description}
        </Text>
      )}
    </div>
    <Switch
      id={id}
      checked={checked}
      onCheckedChange={onCheckedChange}
      disabled={disabled}
    />
  </div>
)

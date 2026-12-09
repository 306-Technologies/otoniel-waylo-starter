import { Select, Tooltip } from "@medusajs/ui"

import { TABLE_LABELS } from "../constants"

type PageSizeSelectProps = {
  value: number
  options: readonly number[]
  onChange: (pageSize: number) => void
}

export const PageSizeSelect = ({
  value,
  options,
  onChange,
}: PageSizeSelectProps) => (
  <div className="w-24">
    <Select
      value={String(value)}
      onValueChange={(next) => onChange(Number(next))}
    >
      <Tooltip content={TABLE_LABELS.pageSize} delayDuration={0}>
        <Select.Trigger className="bg-ui-bg-base !h-7">
          <Select.Value />
        </Select.Trigger>
      </Tooltip>
      <Select.Content>
        {options.map((option) => (
          <Select.Item key={option} value={String(option)}>
            {option} {TABLE_LABELS.items}
          </Select.Item>
        ))}
      </Select.Content>
    </Select>
  </div>
)

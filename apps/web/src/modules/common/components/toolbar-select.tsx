import {
  Select,
  SelectContent,
  SelectItem,
  SelectPrimitive,
} from "@waylo-commerce/ui/components/select"
import { cn } from "@waylo-commerce/ui/lib/utils"
import { ChevronDownIcon } from "lucide-react"

/** A toolbar dropdown: label and value with a chevron, outlined darker while open. */
export default function ToolbarSelect({
  label,
  value,
  options,
  onChange,
  testId,
  separator = ":",
  active = false,
}: {
  label: string
  value: string
  options: { value: string; label: string }[]
  onChange: (value: string) => void
  testId?: string
  /** Between the label and the value: "Sort: Relevance", or "Material A2" with "". */
  separator?: string
  /** Outlined darker, for a dropdown that is filtering. */
  active?: boolean
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectPrimitive.Trigger
        aria-label={label}
        className={cn(
          "group flex shrink-0 items-center gap-2 rounded-xl border border-border bg-card py-2 pl-3.5 pr-3 text-sm outline-none transition-colors",
          "hover:border-foreground focus-visible:shadow-focus data-[state=open]:border-foreground",
          active && "border-foreground"
        )}
        data-testid={testId}
      >
        <span className="text-muted-foreground">
          {label}
          {separator}
        </span>
        <span className="font-semibold">
          {options.find((option) => option.value === value)?.label}
        </span>
        <ChevronDownIcon
          aria-hidden
          size={14}
          className="transition-transform duration-200 ease-emphasized group-data-[state=open]:rotate-180"
        />
      </SelectPrimitive.Trigger>
      <SelectContent
        align="end"
        className="max-h-none min-w-60 rounded-2xl border border-border bg-card p-1 shadow-flyout"
      >
        {options.map((option) => (
          <SelectItem
            key={option.value}
            value={option.value}
            className="rounded-lg px-3 py-2 text-sm"
          >
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

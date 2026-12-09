import { cn } from "@waylo-commerce/ui/lib/utils"
import { SearchIcon } from "lucide-react"

/** A status filter with its count, as on the Orders and Quotes pages. */
export const FilterChip = ({
  label,
  count,
  active,
  onClick,
}: {
  label: string
  count: number
  active: boolean
  onClick: () => void
}) => (
  <button
    type="button"
    aria-pressed={active}
    onClick={onClick}
    className={cn(
      "flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-ui font-medium outline-none transition-colors focus-visible:shadow-focus",
      active
        ? "border-foreground bg-foreground text-background"
        : "border-border bg-card text-foreground hover:bg-muted"
    )}
  >
    {label}
    <span
      className={cn(
        "font-mono text-xs",
        active ? "text-background/70" : "text-muted-foreground"
      )}
    >
      {count}
    </span>
  </button>
)

/** The search box at the start of a list's toolbar. */
export const SearchField = ({
  label,
  placeholder,
  value,
  onChange,
}: {
  label: string
  placeholder: string
  value: string
  onChange: (value: string) => void
}) => (
  <label className="flex h-10 w-full items-center gap-2.5 rounded-xl bg-muted px-3.5 text-sm small:w-80">
    <SearchIcon aria-hidden size={15} className="text-muted-foreground" />
    <span className="sr-only">{label}</span>
    <input
      type="search"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground"
    />
  </label>
)

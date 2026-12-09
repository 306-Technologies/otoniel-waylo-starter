import { Input } from "@medusajs/ui"
import { type ComponentProps, type ElementRef, forwardRef } from "react"

export type SuffixInputProps = ComponentProps<typeof Input> & {
  /** The unit shown inside the input, after the value (for example "units" or "cases"). */
  suffix: string
}

/** A text or number input with its unit shown inside, on the right. */
export const SuffixInput = forwardRef<ElementRef<typeof Input>, SuffixInputProps>(
  ({ suffix, style, ...props }, ref) => (
    <div className="relative">
      <Input ref={ref} {...props} style={{ ...style, paddingRight: `calc(${suffix.length}ch + 1.25rem)` }} />
      <span
        aria-hidden="true"
        className="text-ui-fg-muted txt-compact-small pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3"
      >
        {suffix}
      </span>
    </div>
  ),
)
SuffixInput.displayName = "SuffixInput"

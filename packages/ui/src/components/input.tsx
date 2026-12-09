import { cva, type VariantProps } from "class-variance-authority"
import { Eye, EyeOff, Search } from "lucide-react"
import * as React from "react"
import { cn } from "../lib/utils.js"

/** Field styles shared by inputs, textareas and select triggers. */
const fieldStyles = cn(
  "relative w-full appearance-none rounded-lg bg-muted text-foreground caret-foreground outline-none transition",
  "placeholder:text-muted-foreground",
  "focus-visible:bg-card focus-visible:shadow-outline-active",
  "disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground/60 disabled:placeholder:text-muted-foreground/60",
  "aria-[invalid=true]:shadow-outline-error",
)

const inputVariants = cva(
  cn(
    fieldStyles,
    "[&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden",
  ),
  {
    variants: {
      size: {
        base: "h-10 px-3 py-2 text-sm",
        small: "h-8 px-2.5 py-1.5 text-ui",
      },
    },
    defaultVariants: { size: "base" },
  },
)

type InputProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> &
  VariantProps<typeof inputVariants>

/** A text input. `type="search"` adds a search icon; `type="password"` a show/hide toggle. */
const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, size = "base", ...props }, ref) => {
    const [shown, setShown] = React.useState(false)
    const isPassword = type === "password"
    const isSearch = type === "search"
    const box = size === "small" ? "size-8" : "size-10"
    return (
      <div className="relative">
        <input
          ref={ref}
          type={isPassword && shown ? "text" : type}
          className={cn(
            inputVariants({ size }),
            isSearch && (size === "small" ? "pl-8" : "pl-10"),
            isPassword && (size === "small" ? "pr-8" : "pr-10"),
            className,
          )}
          {...props}
        />
        {isSearch && (
          <span
            aria-hidden
            className={cn(
              "pointer-events-none absolute bottom-0 left-0 flex items-center justify-center text-muted-foreground",
              box,
            )}
          >
            <Search className="size-4" />
          </span>
        )}
        {isPassword && (
          <span
            className={cn(
              "absolute bottom-0 right-0 flex items-center justify-center border-l border-border",
              box,
            )}
          >
            <button
              type="button"
              onClick={() => setShown((value) => !value)}
              className="rounded-sm text-muted-foreground outline-none transition hover:text-foreground focus-visible:text-foreground focus-visible:shadow-ring-focus"
            >
              <span className="sr-only">
                {shown ? "Hide password" : "Show password"}
              </span>
              {shown ? (
                <EyeOff aria-hidden className="size-4" />
              ) : (
                <Eye aria-hidden className="size-4" />
              )}
            </button>
          </span>
        )}
      </div>
    )
  },
)
Input.displayName = "Input"

const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(fieldStyles, "min-h-20 px-3 py-2 text-sm", className)}
    {...props}
  />
))
Textarea.displayName = "Textarea"

export { fieldStyles, Input, inputVariants, Textarea }
export type { InputProps }

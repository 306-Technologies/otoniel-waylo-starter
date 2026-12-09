import {
  CircleAlert,
  CircleCheck,
  Info,
  LoaderCircle,
  TriangleAlert,
} from "lucide-react"
import type { ComponentProps, CSSProperties } from "react"
import { Toaster as Sonner, toast } from "sonner"

/** Renders toasts. Mount once at the root; call `toast.success(...)` anywhere. */
const Toaster = ({ style, ...props }: ComponentProps<typeof Sonner>) => (
  <Sonner
    // Sonner sizes toasts from `--width` (356px by default).
    style={{ "--width": "26rem", ...style } as CSSProperties}
    icons={{
      success: <CircleCheck className="size-4 text-success" />,
      error: <CircleAlert className="size-4 text-destructive" />,
      warning: <TriangleAlert className="size-4 text-warning" />,
      info: <Info className="size-4 text-accent-foreground" />,
      loading: (
        <LoaderCircle className="size-4 animate-spin text-muted-foreground" />
      ),
    }}
    toastOptions={{
      unstyled: true,
      // The storefront's card and button styling (Figma "Workshop" blocks): a white card with
      // the flyout shadow, a semibold title over muted text, and a small primary action.
      classNames: {
        toast:
          "flex w-full items-center gap-x-3 rounded-2xl bg-card p-3 text-sm leading-5 text-card-foreground shadow-flyout",
        icon: "flex min-w-5 shrink-0 items-center justify-center",
        content: "flex min-w-0 flex-1 flex-col gap-0.5",
        title: "font-semibold text-foreground",
        description: "text-muted-foreground",
        actionButton:
          "shrink-0 rounded-xl bg-primary px-3.5 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:shadow-focus",
        cancelButton:
          "shrink-0 rounded-xl border border-border bg-card px-3.5 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:shadow-focus",
      },
    }}
    {...props}
  />
)

export { toast, Toaster }

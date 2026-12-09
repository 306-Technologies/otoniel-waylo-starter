import * as AlertDialogPrimitive from "@radix-ui/react-alert-dialog"
import * as React from "react"
import { createRoot } from "react-dom/client"
import { cn } from "../lib/utils.js"
import { buttonVariants } from "./button.js"
import { overlayStyles } from "./dialog.js"

// A confirmation that needs an answer: no close button, Escape cancels.
const AlertDialog = AlertDialogPrimitive.Root
const AlertDialogTrigger = AlertDialogPrimitive.Trigger

const AlertDialogContent = React.forwardRef<
  React.ElementRef<typeof AlertDialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Content>
>(({ className, ...props }, ref) => (
  <AlertDialogPrimitive.Portal>
    <AlertDialogPrimitive.Overlay className={overlayStyles} />
    <AlertDialogPrimitive.Content
      ref={ref}
      className={cn(
        "fixed left-1/2 top-1/2 z-50 flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 flex-col rounded-lg border border-border bg-card text-card-foreground shadow-flyout outline-none",
        "duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95",
        className,
      )}
      {...props}
    />
  </AlertDialogPrimitive.Portal>
))
AlertDialogContent.displayName = "AlertDialogContent"

const AlertDialogHeader = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn("flex flex-col gap-y-1 px-6 pt-6", className)}
    {...props}
  />
)

const AlertDialogFooter = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn("flex items-center justify-end gap-x-2 p-6", className)}
    {...props}
  />
)

const AlertDialogTitle = React.forwardRef<
  React.ElementRef<typeof AlertDialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <AlertDialogPrimitive.Title
    ref={ref}
    className={cn("text-base font-medium leading-6 text-foreground", className)}
    {...props}
  />
))
AlertDialogTitle.displayName = "AlertDialogTitle"

const AlertDialogDescription = React.forwardRef<
  React.ElementRef<typeof AlertDialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <AlertDialogPrimitive.Description
    ref={ref}
    className={cn("text-sm leading-5 text-muted-foreground", className)}
    {...props}
  />
))
AlertDialogDescription.displayName = "AlertDialogDescription"

/** The confirming button. `variant="danger"` for destructive actions. */
const AlertDialogAction = React.forwardRef<
  React.ElementRef<typeof AlertDialogPrimitive.Action>,
  React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Action> & {
    variant?: "primary" | "danger"
  }
>(({ className, variant = "primary", ...props }, ref) => (
  <AlertDialogPrimitive.Action
    ref={ref}
    className={cn(buttonVariants({ variant, size: "small" }), className)}
    {...props}
  />
))
AlertDialogAction.displayName = "AlertDialogAction"

const AlertDialogCancel = React.forwardRef<
  React.ElementRef<typeof AlertDialogPrimitive.Cancel>,
  React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Cancel>
>(({ className, ...props }, ref) => (
  <AlertDialogPrimitive.Cancel
    ref={ref}
    className={cn(
      buttonVariants({ variant: "secondary", size: "small" }),
      className,
    )}
    {...props}
  />
))
AlertDialogCancel.displayName = "AlertDialogCancel"

type PromptOptions = {
  title: string
  description: string
  confirmText?: string
  cancelText?: string
  variant?: "confirmation" | "danger"
}

/**
 * Asks for confirmation from an event handler: `if (!(await prompt({ title, description })))
 * return`. Renders its own dialog, so no provider is needed.
 */
function usePrompt() {
  return React.useCallback(
    (options: PromptOptions) =>
      new Promise<boolean>((resolve) => {
        const host = document.createElement("div")
        document.body.appendChild(host)
        const root = createRoot(host)
        const finish = (answer: boolean) => {
          resolve(answer)
          // Let the close animation run before unmounting.
          setTimeout(() => {
            root.unmount()
            host.remove()
          }, 200)
        }
        root.render(<Prompt {...options} onAnswer={finish} />)
      }),
    [],
  )
}

function Prompt({
  title,
  description,
  confirmText = "Confirm",
  cancelText = "Cancel",
  variant = "confirmation",
  onAnswer,
}: PromptOptions & { onAnswer: (answer: boolean) => void }) {
  const [open, setOpen] = React.useState(true)
  const answer = (value: boolean) => {
    setOpen(false)
    onAnswer(value)
  }
  return (
    <AlertDialog open={open} onOpenChange={(next) => !next && answer(false)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => answer(false)}>
            {cancelText}
          </AlertDialogCancel>
          <AlertDialogAction
            variant={variant === "danger" ? "danger" : "primary"}
            onClick={() => answer(true)}
          >
            {confirmText}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  usePrompt,
}

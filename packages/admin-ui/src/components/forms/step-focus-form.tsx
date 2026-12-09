import { RouteFocusModal } from "@medusajs/dashboard/components"
import { Button, ProgressTabs } from "@medusajs/ui"
import { useState, type ReactNode } from "react"
import { FormProvider, type FieldValues, type Path, type UseFormReturn } from "react-hook-form"

export type FormStep<T extends FieldValues> = {
  id: string
  label: string
  /** Fields checked before moving past this step. */
  fields: readonly Path<T>[]
  content: ReactNode
}

export type StepFocusFormProps<T extends FieldValues> = {
  form: UseFormReturn<T>
  steps: FormStep<T>[]
  onSubmit: (values: T) => Promise<void> | void
  submitLabel: string
  isSubmitting?: boolean
}

type Status = "not-started" | "in-progress" | "completed"

/**
 * A create form split into steps inside a RouteFocusModal: progress tabs in the header,
 * Back / Continue in the footer, and each step's fields validated before the next opens.
 * Render it as the child of `<RouteFocusModal>`.
 */
export const StepFocusForm = <T extends FieldValues>({
  form,
  steps,
  onSubmit,
  submitLabel,
  isSubmitting,
}: StepFocusFormProps<T>) => {
  const [index, setIndex] = useState(0)
  const [reached, setReached] = useState(0)
  const step = steps[index]
  const isLast = index === steps.length - 1

  const status = (position: number): Status =>
    position === index ? "in-progress" : position < reached || position < index ? "completed" : "not-started"

  // Moving forward checks every step on the way; moving back is always allowed.
  const goTo = async (target: number) => {
    if (target <= index) {
      setIndex(target)
      return
    }
    for (let position = index; position < target; position++) {
      const current = steps[position]
      if (current && !(await form.trigger(current.fields as Path<T>[]))) {
        setIndex(position)
        return
      }
    }
    setIndex(target)
    setReached((previous) => Math.max(previous, target))
  }

  const submit = form.handleSubmit(onSubmit)

  if (!step) {
    return null
  }

  return (
    <FormProvider {...form}>
      <form
        noValidate
        className="flex h-full flex-col overflow-hidden"
        onSubmit={(event) => {
          event.preventDefault()
          if (isLast) {
            void submit(event)
          } else {
            void goTo(index + 1)
          }
        }}
      >
        <ProgressTabs
          value={step.id}
          onValueChange={(id) => void goTo(steps.findIndex((entry) => entry.id === id))}
          className="flex h-full flex-col overflow-hidden"
        >
          <RouteFocusModal.Header>
            <div className="-my-2 w-full border-l">
              <ProgressTabs.List className="flex w-full items-center justify-start">
                {steps.map((entry, position) => (
                  <ProgressTabs.Trigger
                    key={entry.id}
                    value={entry.id}
                    status={status(position)}
                    className="truncate"
                  >
                    {entry.label}
                  </ProgressTabs.Trigger>
                ))}
              </ProgressTabs.List>
            </div>
          </RouteFocusModal.Header>
          <RouteFocusModal.Body className="flex flex-1 flex-col overflow-y-auto">
            {steps.map((entry) => (
              // Layout classes sit on an inner div: on Content they would override the `hidden` of inactive steps.
              <ProgressTabs.Content key={entry.id} value={entry.id}>
                <div className="flex justify-center px-6 py-16">
                  <div className="flex w-full max-w-2xl flex-col gap-y-8">{entry.content}</div>
                </div>
              </ProgressTabs.Content>
            ))}
          </RouteFocusModal.Body>
        </ProgressTabs>
        <RouteFocusModal.Footer>
          <div className="flex items-center justify-end gap-x-2">
            {index === 0 ? (
              <RouteFocusModal.Close asChild>
                <Button size="small" variant="secondary" type="button">
                  Cancel
                </Button>
              </RouteFocusModal.Close>
            ) : (
              <Button size="small" variant="secondary" type="button" onClick={() => setIndex(index - 1)}>
                Back
              </Button>
            )}
            <Button size="small" type="submit" isLoading={isLast && isSubmitting}>
              {isLast ? submitLabel : "Continue"}
            </Button>
          </div>
        </RouteFocusModal.Footer>
      </form>
    </FormProvider>
  )
}

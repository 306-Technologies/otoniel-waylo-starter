import { Label, Text } from "@medusajs/ui"
import {
  cloneElement,
  isValidElement,
  useId,
  type ReactElement,
  type ReactNode,
} from "react"

type ControlProps = {
  id?: string
  "aria-invalid"?: boolean
  "aria-describedby"?: string
  "aria-required"?: boolean
}

export type FieldProps = {
  label: string
  /**
   * Id of the control the label points at. Pass it when the child is not the
   * control itself (a Controller, or a Select whose trigger holds the id).
   * Without it, the child gets a generated id.
   */
  htmlFor?: string
  description?: string
  /** A short note under the control, such as what the value works out to. */
  hint?: string
  error?: string
  required?: boolean
  optional?: boolean
  children: ReactNode
}

function isControl(node: ReactNode): node is ReactElement<ControlProps> {
  return isValidElement(node)
}

// Label, description and error for one form control. The control gets the
// aria attributes that tie it to the description and error.
export const Field = ({
  label,
  htmlFor,
  description,
  hint,
  error,
  required = false,
  optional = false,
  children,
}: FieldProps) => {
  const generatedId = useId()
  const controlId = htmlFor ?? `${generatedId}-control`
  const descriptionId = `${generatedId}-description`
  const errorId = `${generatedId}-error`
  const hintId = `${generatedId}-hint`
  const describedBy =
    [description && descriptionId, hint && !error && hintId, error && errorId]
      .filter(Boolean)
      .join(" ") || undefined

  const control = isControl(children)
    ? cloneElement(children, {
        ...(htmlFor ? {} : { id: controlId }),
        "aria-invalid": error ? true : undefined,
        "aria-describedby": describedBy,
        "aria-required": required ? true : undefined,
      })
    : children

  return (
    <div className="flex flex-col gap-y-2">
      <Label htmlFor={controlId} size="small" weight="plus">
        {label}
        {required && (
          <span aria-hidden="true" className="text-ui-fg-error ml-0.5">
            *
          </span>
        )}
        {optional && (
          <span className="text-ui-fg-muted font-normal"> (optional)</span>
        )}
      </Label>
      {description && (
        <Text id={descriptionId} size="small" className="text-ui-fg-subtle">
          {description}
        </Text>
      )}
      {control}
      {hint && !error && (
        <Text id={hintId} size="small" className="text-ui-fg-subtle">
          {hint}
        </Text>
      )}
      {error && (
        <Text id={errorId} role="alert" size="small" className="text-ui-fg-error">
          {error}
        </Text>
      )}
    </div>
  )
}

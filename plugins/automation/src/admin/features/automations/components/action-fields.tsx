import { Input, Textarea } from "@medusajs/ui"
import { Field } from "@waylo-commerce/admin-ui"
import { useFormContext, useWatch } from "react-hook-form"
import type { AutomationFormValues } from "../schemas/automation-form.schema"

export const ActionFields = ({ index }: { index: number }) => {
  const { control, register, formState } = useFormContext<AutomationFormValues>()
  const action = useWatch({ control, name: `actions.${index}` })
  const errors = formState.errors.actions?.[index]

  if (!action) {
    return null
  }

  if (action.type === "webhook") {
    return (
      <Field
        label="URL"
        htmlFor={`actions-${index}-url`}
        description={action.url_hint ? `Saved (${action.url_hint}). Leave empty to keep it.` : undefined}
        error={errors?.url?.message}
      >
        <Input id={`actions-${index}-url`} placeholder="https://" autoComplete="off" {...register(`actions.${index}.url`)} />
      </Field>
    )
  }

  if (action.type === "email") {
    return (
      <div className="flex flex-col gap-y-4">
        <Field label="To" htmlFor={`actions-${index}-to`} description="Comma-separated" error={errors?.to?.message}>
          <Input id={`actions-${index}-to`} placeholder="ops@example.com" {...register(`actions.${index}.to`)} />
        </Field>
        <Field
          label="Template"
          htmlFor={`actions-${index}-template`}
          description="Email provider template ID"
          error={errors?.template?.message}
        >
          <Input id={`actions-${index}-template`} {...register(`actions.${index}.template`)} />
        </Field>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-y-4">
      <Field
        label="Incoming webhook URL"
        htmlFor={`actions-${index}-webhook_url`}
        description={action.webhook_url_hint ? `Saved (${action.webhook_url_hint}). Leave empty to keep it.` : undefined}
        error={errors?.webhook_url?.message}
      >
        <Input
          id={`actions-${index}-webhook_url`}
          placeholder="https://hooks.slack.com/services/…"
          autoComplete="off"
          {...register(`actions.${index}.webhook_url`)}
        />
      </Field>
      <Field
        label="Message"
        htmlFor={`actions-${index}-text`}
        description="Use {{data.field}} for event fields"
        error={errors?.text?.message}
      >
        <Textarea id={`actions-${index}-text`} {...register(`actions.${index}.text`)} />
      </Field>
    </div>
  )
}

import { standardSchemaResolver } from "@hookform/resolvers/standard-schema"
import { RouteFocusModal, useRouteModal } from "@medusajs/dashboard/components"
import { Trash } from "@medusajs/icons"
import { Button, clx, Heading, Input, Label, Select, Switch, Text, Textarea, toast } from "@medusajs/ui"
import { Field } from "@waylo-commerce/admin-ui"
import { useState } from "react"
import { Controller, FormProvider, useFieldArray, useForm, useWatch, type FieldErrors } from "react-hook-form"
import { ACTION_LABELS, eventLabel } from "../labels"
import { useCreateAutomation, useUpdateAutomation } from "../mutations"
import { useAutomationEvents } from "../queries"
import {
  AutomationFormSchema,
  emptyAction,
  toAutomationBody,
  toFormValues,
  type ActionFormValues,
  type AutomationFormValues,
} from "../schemas/automation-form.schema"
import { holdSecrets } from "../secrets"
import { actionTitle, conditionsSummary } from "../summary"
import type { Automation, AutomationActionType } from "../types"
import { ActionFields } from "./action-fields"
import { ConditionsFields } from "./conditions-fields"
import { AutomationFlow, FLOW_CANVAS, type FlowNodeId } from "./flow/automation-flow"
import type { FlowNodeStatus } from "./flow/flow-node"

const MAX_ACTIONS = 10

const actionIndex = (id: FlowNodeId): number | null =>
  id.startsWith("action-") ? Number(id.slice("action-".length)) : null

// Whether a step has what the schema requires, so the flow can say which steps
// still need setting up before a save is tried. Mirrors the required fields in
// automation-form.schema.ts, not its format checks.
const statusOf = (complete: boolean): FlowNodeStatus => (complete ? "ready" : "incomplete")

const actionComplete = (action: ActionFormValues): boolean => {
  if (action.type === "webhook") {
    return Boolean(action.url.trim() || action.id)
  }
  if (action.type === "email") {
    return Boolean(action.to.trim() && action.template.trim())
  }
  return Boolean((action.webhook_url.trim() || action.id) && action.text.trim())
}

const invalidNodes = (errors: FieldErrors<AutomationFormValues>): FlowNodeId[] => [
  ...(errors.name || errors.event ? (["trigger"] as const) : []),
  ...(errors.rules ? (["conditions"] as const) : []),
  ...(Array.isArray(errors.actions)
    ? errors.actions.flatMap((entry, index): FlowNodeId[] => (entry ? [`action-${index}`] : []))
    : []),
]

export const AutomationForm = ({ automation }: { automation?: Automation }) => {
  const { handleSuccess } = useRouteModal()
  const { data: catalog, isError: eventsFailed } = useAutomationEvents()
  const create = useCreateAutomation()
  const update = useUpdateAutomation(automation?.id ?? "")
  const [selected, setSelected] = useState<FlowNodeId>("trigger")
  const form = useForm<AutomationFormValues>({
    resolver: standardSchemaResolver(AutomationFormSchema),
    defaultValues: toFormValues(automation),
  })
  const {
    register,
    control,
    setValue,
    formState: { errors },
  } = form
  const actions = useFieldArray({ control, name: "actions" })
  const [name, eventName, isActive, match, rules, actionValues] = useWatch({
    control,
    name: ["name", "event", "is_active", "match", "rules", "actions"],
  })
  const events = catalog?.events ?? []
  const event = events.find((entry) => entry.name === eventName)
  const groups = [...new Set(events.map((entry) => entry.group))]
  const selectedAction = actionIndex(selected)

  const addAction = (type: AutomationActionType) => {
    actions.append(emptyAction(type))
    setSelected(`action-${actions.fields.length}`)
  }

  const removeAction = (index: number) => {
    actions.remove(index)
    setSelected(index > 0 ? `action-${index - 1}` : "conditions")
  }

  const onSubmit = form.handleSubmit(
    async (values) => {
      try {
        const body = toAutomationBody(values)
        const saved = automation ? await update.mutateAsync(body) : await create.mutateAsync(body)
        holdSecrets(saved.automation.id, saved.secrets)
        toast.success("Automation saved")
        handleSuccess(`/settings/automations/${saved.automation.id}`)
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Couldn't save automation")
      }
    },
    (invalid) => {
      const [first] = invalidNodes(invalid)
      if (first) {
        setSelected(first)
      }
      toast.error(typeof invalid.actions?.message === "string" ? invalid.actions.message : "Fix the highlighted steps")
    }
  )

  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={onSubmit} className="flex h-full flex-col overflow-hidden">
        <RouteFocusModal.Header />
        <RouteFocusModal.Body className="flex flex-1 overflow-hidden">
          <div className={clx(FLOW_CANVAS, "flex flex-1 flex-col items-center overflow-y-auto px-6 py-8")}>
            <div className="flex w-full max-w-[440px] flex-col gap-y-1 pb-6">
              <RouteFocusModal.Title asChild>
                <Heading level="h1">{automation ? `Edit ${automation.name}` : "Create automation"}</Heading>
              </RouteFocusModal.Title>
              <RouteFocusModal.Description asChild>
                <Text size="small" className="text-ui-fg-subtle">
                  Click a step to set it up.
                </Text>
              </RouteFocusModal.Description>
            </div>
            <AutomationFlow
              trigger={{
                title: event?.label ?? "Choose an event",
                subtitle: [name || "Untitled", isActive ? null : "paused"].filter(Boolean).join(" · "),
                muted: !event,
                status: statusOf(Boolean(event && name?.trim())),
              }}
              conditions={{
                ...conditionsSummary(rules ?? [], match, event),
                status: statusOf(
                  (rules ?? []).every((rule) => rule.field && (rule.operator === "exists" || rule.value.trim()))
                ),
              }}
              actions={(actionValues ?? []).map((action, index) => ({
                key: actions.fields[index]?.id ?? String(index),
                type: action.type,
                ...actionTitle(action.type, action),
                status: statusOf(actionComplete(action)),
              }))}
              selected={selected}
              invalid={invalidNodes(errors)}
              onSelect={setSelected}
              onAddAction={addAction}
              canAddAction={actions.fields.length < MAX_ACTIONS}
            />
          </div>

          <div className="bg-ui-bg-base flex basis-1/3 shrink-0 flex-col gap-y-6 overflow-y-auto border-l p-6">
            {selected === "trigger" && (
              <>
                <div>
                  <Heading level="h2">Trigger</Heading>
                  <Text size="small" className="text-ui-fg-subtle">
                    The store event that starts this automation.
                  </Text>
                </div>
                <Field label="Name" htmlFor="name" error={errors.name?.message}>
                  <Input id="name" placeholder="Big orders to the ERP" {...register("name")} />
                </Field>
                <Field label="Description" htmlFor="description" optional>
                  <Textarea id="description" {...register("description")} />
                </Field>
                <Field
                  label="Event"
                  htmlFor="event"
                  error={eventsFailed ? "Couldn't load events." : errors.event?.message}
                >
                  <Controller
                    control={control}
                    name="event"
                    render={({ field }) => (
                      <Select
                        value={field.value}
                        onValueChange={(next) => {
                          field.onChange(next)
                          setValue("rules", [])
                        }}
                      >
                        <Select.Trigger id="event">
                          <Select.Value placeholder="Choose an event" />
                        </Select.Trigger>
                        <Select.Content>
                          {groups.map((group) => (
                            <Select.Group key={group}>
                              <Select.Label>{group}</Select.Label>
                              {events
                                .filter((entry) => entry.group === group)
                                .map((entry) => (
                                  <Select.Item key={entry.name} value={entry.name}>
                                    {entry.label}
                                  </Select.Item>
                                ))}
                            </Select.Group>
                          ))}
                        </Select.Content>
                      </Select>
                    )}
                  />
                </Field>
                <div className="flex items-center gap-x-2">
                  <Controller
                    control={control}
                    name="is_active"
                    render={({ field }) => <Switch id="is_active" checked={field.value} onCheckedChange={field.onChange} />}
                  />
                  <Label htmlFor="is_active" size="small">
                    Active
                  </Label>
                </div>
              </>
            )}

            {selected === "conditions" && (
              <>
                <div>
                  <Heading level="h2">If</Heading>
                  <Text size="small" className="text-ui-fg-subtle">
                    {event
                      ? `Only run for ${eventLabel(events, event.name).toLowerCase()} events that match.`
                      : "Choose an event first."}
                  </Text>
                </div>
                <ConditionsFields event={event} />
              </>
            )}

            {selectedAction !== null && actionValues?.[selectedAction] && (
              <>
                <div className="flex items-start justify-between gap-x-2">
                  <Heading level="h2">{ACTION_LABELS[actionValues[selectedAction].type]}</Heading>
                  <Button
                    size="small"
                    variant="secondary"
                    type="button"
                    disabled={actions.fields.length === 1}
                    onClick={() => removeAction(selectedAction)}
                  >
                    <Trash />
                    Remove
                  </Button>
                </div>
                <ActionFields index={selectedAction} />
              </>
            )}
          </div>
        </RouteFocusModal.Body>
        <RouteFocusModal.Footer>
          <div className="flex items-center justify-end gap-x-2">
            <RouteFocusModal.Close asChild>
              <Button size="small" variant="secondary" type="button">
                Cancel
              </Button>
            </RouteFocusModal.Close>
            <Button size="small" type="submit" isLoading={create.isPending || update.isPending}>
              Save
            </Button>
          </div>
        </RouteFocusModal.Footer>
      </form>
    </FormProvider>
  )
}

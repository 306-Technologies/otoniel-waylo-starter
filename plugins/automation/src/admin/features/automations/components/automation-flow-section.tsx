import { ActionMenu } from "@medusajs/dashboard/components"
import { ArrowPath, PaperPlane, PencilSquare, PlaySolid, Trash } from "@medusajs/icons"
import { Badge, Button, clx, Container, Heading, Text, toast, usePrompt } from "@medusajs/ui"
import { formatDateAndTime } from "@waylo-commerce/utils"
import { useNavigate } from "react-router-dom"
import { useDeleteAutomation, useRotateSecret, useSendTestAutomation, useUpdateAutomation } from "../mutations"
import { useAutomationEvents } from "../queries"
import { actionTitle, conditionsSummary } from "../summary"
import type { Automation, AutomationAction, AutomationSecret } from "../types"
import { AutomationFlow, FLOW_CANVAS } from "./flow/automation-flow"

export const AutomationFlowSection = ({
  automation,
  onSecret,
}: {
  automation: Automation
  onSecret: (secret: AutomationSecret) => void
}) => {
  const navigate = useNavigate()
  const prompt = usePrompt()
  const { data: catalog } = useAutomationEvents()
  const sendTest = useSendTestAutomation(automation.id)
  const remove = useDeleteAutomation(automation.id)
  const rotate = useRotateSecret(automation.id)
  const update = useUpdateAutomation(automation.id)
  const event = catalog?.events.find((entry) => entry.name === automation.event)

  const runTest = async () => {
    try {
      const { deliveries } = await sendTest.mutateAsync()
      const delivered = deliveries.filter((delivery) => delivery.status === "delivered").length
      if (delivered === deliveries.length) {
        toast.success(`Test delivered to ${delivered} action${delivered === 1 ? "" : "s"}`)
      } else {
        toast.error(`${deliveries.length - delivered} of ${deliveries.length} test deliveries failed`)
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't send test")
    }
  }

  const resume = async () => {
    try {
      await update.mutateAsync({ is_active: true })
      toast.success("Automation resumed")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't resume automation")
    }
  }

  const deleteAutomation = async () => {
    const confirmed = await prompt({
      title: `Delete ${automation.name}?`,
      description: "This can't be undone.",
      confirmText: "Delete",
      cancelText: "Cancel",
    })
    if (!confirmed) {
      return
    }
    try {
      await remove.mutateAsync()
      toast.success("Automation deleted")
      navigate("/settings/automations", { replace: true })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't delete automation")
    }
  }

  const rotateSecret = async (action: AutomationAction) => {
    const confirmed = await prompt({
      title: "Rotate the signing secret?",
      description: "The current secret stops working immediately.",
      confirmText: "Rotate",
      cancelText: "Cancel",
    })
    if (!confirmed) {
      return
    }
    try {
      const { secret } = await rotate.mutateAsync(action.id)
      onSecret(secret)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't rotate secret")
    }
  }

  return (
    <Container className="divide-y p-0">
      <div className="flex items-center justify-between px-6 py-4">
        <div className="flex items-center gap-x-2">
          <Heading>{automation.name}</Heading>
          <Badge size="2xsmall" color={automation.is_active ? "green" : automation.paused_at ? "orange" : "grey"}>
            {automation.is_active ? "Active" : automation.paused_at ? "Paused automatically" : "Paused"}
          </Badge>
        </div>
        <ActionMenu
          groups={[
            {
              actions: [
                { icon: <PencilSquare />, label: "Edit", to: "edit" },
                { icon: <PaperPlane />, label: "Send test", onClick: runTest },
                ...(automation.is_active ? [] : [{ icon: <PlaySolid />, label: "Resume", onClick: resume }]),
              ],
            },
            { actions: [{ icon: <Trash />, label: "Delete", onClick: deleteAutomation }] },
          ]}
        />
      </div>
      <div className={clx(FLOW_CANVAS, "flex flex-col items-center px-6 py-8")}>
        <AutomationFlow
          trigger={{ title: event?.label ?? automation.event, subtitle: automation.is_active ? undefined : "Paused" }}
          conditions={conditionsSummary(
            automation.conditions?.rules ?? [],
            automation.conditions?.match ?? "all",
            event
          )}
          actions={automation.actions.map((action) => ({
            key: action.id,
            type: action.type,
            ...actionTitle(action.type, { ...action.config, to: (action.config.to ?? []).join(", ") }),
            menu:
              action.type === "webhook" ? (
                <ActionMenu
                  groups={[
                    { actions: [{ icon: <ArrowPath />, label: "Rotate secret", onClick: () => rotateSecret(action) }] },
                  ]}
                />
              ) : undefined,
          }))}
        />
        {!automation.is_active && (
          <div className="flex flex-col items-center gap-y-2 pt-4 text-center">
            {automation.paused_at && (
              <>
                <Text size="small" className="text-ui-fg-error">
                  {formatDateAndTime(automation.paused_at)}: {automation.paused_reason}
                </Text>
                <Text size="small" className="text-ui-fg-subtle">
                  Resuming resends held deliveries.
                </Text>
              </>
            )}
            <Button size="small" variant="secondary" onClick={resume} isLoading={update.isPending}>
              Resume
            </Button>
          </div>
        )}
      </div>
    </Container>
  )
}

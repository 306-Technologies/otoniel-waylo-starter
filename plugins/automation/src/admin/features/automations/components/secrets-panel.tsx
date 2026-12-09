import { Button, Container, Heading, Text, toast } from "@medusajs/ui"
import type { AutomationAction, AutomationSecret } from "../types"

const copy = async (value: string) => {
  try {
    await navigator.clipboard.writeText(value)
    toast.success("Copied")
  } catch {
    toast.error("Couldn't copy secret")
  }
}

// Shown once after saving or rotating; the API never returns a secret again.
const actionLabel = (actions: AutomationAction[], actionId: string): string => {
  const index = actions.findIndex((action) => action.id === actionId)
  const hint = actions[index]?.config.url_hint
  return index < 0 ? "Webhook" : `Webhook ${index + 1}${hint ? ` · ${hint}` : ""}`
}

export const SecretsPanel = ({
  secrets,
  actions,
  onDone,
}: {
  secrets: AutomationSecret[]
  actions: AutomationAction[]
  onDone: () => void
}) =>
  secrets.length ? (
    <Container className="flex flex-col gap-y-3 px-6 py-4">
      <div>
        <Heading level="h2">Signing secret</Heading>
        <Text size="small" className="text-ui-fg-subtle">
          Copy it now. It won't be shown again.
        </Text>
      </div>
      {secrets.map(({ action_id, secret }) => (
        <div key={action_id} className="bg-ui-bg-subtle flex items-center justify-between gap-x-3 rounded-md px-3 py-2">
          <div className="flex min-w-0 flex-col">
            <Text size="xsmall" className="text-ui-fg-subtle">
              {actionLabel(actions, action_id)}
            </Text>
            <code className="txt-compact-small break-all">{secret}</code>
          </div>
          <Button size="small" variant="secondary" type="button" onClick={() => copy(secret)}>
            Copy
          </Button>
        </div>
      ))}
      <div>
        <Button size="small" variant="secondary" type="button" onClick={onDone}>
          I've stored it
        </Button>
      </div>
    </Container>
  ) : null

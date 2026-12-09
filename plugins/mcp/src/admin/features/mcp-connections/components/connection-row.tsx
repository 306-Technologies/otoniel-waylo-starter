import { Badge, Button, Text, toast, usePrompt } from "@medusajs/ui"
import { formatDateAndTime } from "@waylo-commerce/utils"
import { useRevokeMcpConnection } from "../mutations"
import type { McpConnection } from "../types"

export const ConnectionRow = ({
  connection,
  scope,
  showActor = false,
}: {
  connection: McpConnection
  scope: "mine" | "everyone"
  showActor?: boolean
}) => {
  const revoke = useRevokeMcpConnection(scope)
  const prompt = usePrompt()

  const onRevoke = async () => {
    const confirmed = await prompt({
      title: `Disconnect ${connection.client_name}?`,
      description: "It loses access now and must sign in again to reconnect.",
      confirmText: "Disconnect",
      cancelText: "Cancel",
    })
    if (!confirmed) {
      return
    }
    try {
      await revoke.mutateAsync(connection.id)
      toast.success(`${connection.client_name} was disconnected`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't disconnect the client")
    }
  }

  return (
    <div className="flex items-center justify-between gap-x-4 px-6 py-4">
      <div className="flex min-w-0 flex-col gap-y-1">
        <div className="flex items-center gap-x-2">
          <Text size="small" weight="plus" className="truncate">
            {connection.client_name}
          </Text>
          <Badge size="2xsmall" color={connection.endpoint === "admin" ? "blue" : "green"}>
            {connection.endpoint === "admin" ? "Staff" : "Buyer"}
          </Badge>
        </div>
        <Text size="small" className="text-ui-fg-subtle">
          {showActor ? `${connection.actor_id} · ` : ""}Connected {formatDateAndTime(connection.created_at)}
        </Text>
      </div>
      <Button size="small" variant="secondary" isLoading={revoke.isPending} onClick={onRevoke}>
        Disconnect
      </Button>
    </div>
  )
}

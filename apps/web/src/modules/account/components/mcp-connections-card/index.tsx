import { usePrompt } from "@waylo-commerce/ui/components/alert-dialog"
import { Card } from "@waylo-commerce/ui/components/card"
import { Text } from "@waylo-commerce/ui/components/text"
import { toast } from "@waylo-commerce/ui/components/toaster"
import { formatDateAndTime } from "@waylo-commerce/utils"
import { revokeMcpConnection } from "@/lib/data/mcp-connections"
import Button from "@/modules/common/components/button"
import type { McpConnection } from "@/types/mcp"
import { useState } from "react"

const McpConnectionsCard = ({
  connections,
}: {
  connections: McpConnection[]
}) => {
  const [revoking, setRevoking] = useState<string | null>(null)
  const dialog = usePrompt()

  const disconnect = async (connection: McpConnection) => {
    const confirmed = await dialog({
      title: `Disconnect ${connection.client_name}?`,
      description:
        "It stops working at once. Connecting it again needs a new sign-in.",
      confirmText: "Disconnect",
      cancelText: "Cancel",
      variant: "danger",
    })
    if (!confirmed) {
      return
    }

    setRevoking(connection.id)
    try {
      await revokeMcpConnection(connection.id)
      toast.success(`${connection.client_name} was disconnected.`)
    } catch {
      toast.error("It couldn't be disconnected. Try again.")
    } finally {
      setRevoking(null)
    }
  }

  return (
    <Card className="p-0 divide-y divide-border">
      {connections.length === 0 ? (
        <Text className="p-4 text-muted-foreground">
          No AI client is connected to your account.
        </Text>
      ) : (
        connections.map((connection) => (
          <div
            key={connection.id}
            className="flex items-center justify-between gap-x-4 p-4"
            data-testid="mcp-connection"
          >
            <div className="flex flex-col min-w-0">
              <Text className="font-medium truncate">
                {connection.client_name}
              </Text>
              <Text className="text-muted-foreground text-sm">
                Connected {formatDateAndTime(connection.created_at)}
              </Text>
            </div>
            <Button
              variant="secondary"
              size="small"
              onClick={() => disconnect(connection)}
              isLoading={revoking === connection.id}
              disabled={revoking !== null}
              data-testid="disconnect-mcp-connection"
            >
              Disconnect
            </Button>
          </div>
        ))
      )}
    </Card>
  )
}

export default McpConnectionsCard

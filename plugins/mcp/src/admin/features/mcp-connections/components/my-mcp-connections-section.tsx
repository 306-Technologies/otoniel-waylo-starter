import { NoRecords } from "@medusajs/dashboard/components"
import { Container, Heading, Text } from "@medusajs/ui"
import { useMyMcpConnections } from "../queries"
import { ConnectionRow } from "./connection-row"

export const MyMcpConnectionsSection = () => {
  const { data, isLoading, isError } = useMyMcpConnections()

  return (
    <Container className="divide-y p-0">
      <div className="flex flex-col gap-y-1 px-6 py-4">
        <Heading level="h2">AI clients</Heading>
        <Text size="small" className="text-ui-fg-subtle">
          AI clients you connected to the MCP server.
        </Text>
      </div>
      {isLoading && (
        <Text size="small" className="text-ui-fg-subtle px-6 py-4">
          Loading…
        </Text>
      )}
      {isError && (
        <Text size="small" className="text-ui-fg-error px-6 py-4">
          Couldn't load AI clients.
        </Text>
      )}
      {data && data.connections.length === 0 && (
        <NoRecords title="No AI clients" message="There are no AI clients to display." />
      )}
      {data?.connections.map((connection) => (
        <ConnectionRow key={connection.id} connection={connection} scope="mine" />
      ))}
    </Container>
  )
}

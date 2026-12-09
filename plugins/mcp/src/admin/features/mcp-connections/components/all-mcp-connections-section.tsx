import { NoRecords } from "@medusajs/dashboard/components"
import { Container, Heading, Text } from "@medusajs/ui"
import { useAllMcpConnections } from "../queries"
import { ConnectionRow } from "./connection-row"

export const AllMcpConnectionsSection = () => {
  const { data, isLoading, isError } = useAllMcpConnections()

  return (
    <Container className="divide-y p-0">
      <div className="flex flex-col gap-y-1 px-6 py-4">
        <Heading level="h2">Connected clients</Heading>
        <Text size="small" className="text-ui-fg-subtle">
          AI clients connected by staff and buyers.
        </Text>
      </div>
      {isLoading && (
        <Text size="small" className="text-ui-fg-subtle px-6 py-4">
          Loading…
        </Text>
      )}
      {isError && (
        <Text size="small" className="text-ui-fg-subtle px-6 py-4">
          Only Super Admins can view this.
        </Text>
      )}
      {data && data.connections.length === 0 && (
        <NoRecords title="No AI clients" message="There are no AI clients to display." />
      )}
      {data?.connections.map((connection) => (
        <ConnectionRow key={connection.id} connection={connection} scope="everyone" showActor />
      ))}
    </Container>
  )
}

import { Heading } from "@waylo-commerce/ui/components/heading"
import { Text } from "@waylo-commerce/ui/components/text"
import { retrieveCustomer } from "@/lib/data/customer"
import { listMcpConnections } from "@/lib/data/mcp-connections"
import AccountSpinner from "@/modules/account/components/account-spinner"
import McpConnectionsCard from "@/modules/account/components/mcp-connections-card"
import { createFileRoute, notFound } from "@tanstack/react-router"

export const Route = createFileRoute(
  "/$countryCode/_main/account/_dashboard/ai-clients"
)({
  loader: async () => {
    const customer = await retrieveCustomer()

    if (!customer) {
      throw notFound()
    }

    return { connections: await listMcpConnections() }
  },
  head: () => ({
    meta: [
      { title: "AI clients" },
      {
        name: "description",
        content: "AI clients connected to your account.",
      },
    ],
  }),
  pendingComponent: AccountSpinner,
  component: AiClients,
})

function AiClients() {
  const { connections } = Route.useLoaderData()

  return (
    <div className="w-full flex flex-col gap-y-4">
      <Heading>AI clients</Heading>
      <Text className="text-muted-foreground">
        AI clients you connected by signing in can act on your account: your
        company, approval requests, quotes, carts and orders. Placing orders,
        accepting quotes and deciding approvals ask you to confirm first. What
        they read is sent to the AI provider behind the client.
      </Text>
      <McpConnectionsCard connections={connections} />
    </div>
  )
}

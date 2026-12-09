import { mutate } from "@/lib/data/mutate"
import * as mcpConnections from "@/lib/data/server/mcp-connections"
import { createServerFn } from "@tanstack/react-start"

const listMcpConnectionsFn = createServerFn({
  method: "GET",
  strict: { output: false },
}).handler(() => mcpConnections.listMcpConnections())

const revokeMcpConnectionFn = createServerFn({
  method: "POST",
  strict: { output: false },
})
  .validator((id: string) => id)
  .handler(({ data }) => mcpConnections.revokeMcpConnection(data))

export const listMcpConnections = () => listMcpConnectionsFn()

export const revokeMcpConnection = (id: string) =>
  mutate(() => revokeMcpConnectionFn({ data: id }))

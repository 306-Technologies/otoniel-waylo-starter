import type { StoreApiComponents } from "@waylo-commerce/types"

export type McpConnection = StoreApiComponents["schemas"]["McpConnection"]

export type StoreMcpConnectionsResponse = {
  connections: McpConnection[]
  count: number
  limit: number
  offset: number
}

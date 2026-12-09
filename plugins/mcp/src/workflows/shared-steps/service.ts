import type { MedusaContainer } from "@medusajs/framework/types"
import { MCP_AUTH_MODULE } from "../../modules/mcp-auth"
import type McpAuthModuleService from "../../modules/mcp-auth/service"

export const mcpAuthService = (container: MedusaContainer) =>
  container.resolve<McpAuthModuleService>(MCP_AUTH_MODULE)

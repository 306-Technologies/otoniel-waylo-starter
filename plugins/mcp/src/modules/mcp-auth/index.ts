import { Module } from "@medusajs/framework/utils"
import McpAuthModuleService from "./service"

export const MCP_AUTH_MODULE = "mcpAuth"

export default Module(MCP_AUTH_MODULE, {
  service: McpAuthModuleService,
})

import { defineRouteConfig } from "@medusajs/admin-sdk"
import { LayoutComposer } from "@medusajs/dashboard/components"
import { Sparkles } from "@medusajs/icons"
import { AllMcpConnectionsSection } from "../../../features/mcp-connections/components/all-mcp-connections-section"
import { McpAuditSection } from "../../../features/mcp-connections/components/mcp-audit-section"
import { McpSettingsSection } from "../../../features/mcp-settings/components/mcp-settings-section"

const McpSettingsPage = () => (
  <LayoutComposer
    widgetsZonePrefix="mcp.details"
    preferredLayoutId="core:single-column"
    sections={{
      main: (
        <>
          <LayoutComposer.Entry id="McpSettingsSection">
            <McpSettingsSection />
          </LayoutComposer.Entry>
          <LayoutComposer.Entry id="McpConnectionsSection">
            <AllMcpConnectionsSection />
          </LayoutComposer.Entry>
          <LayoutComposer.Entry id="McpAuditSection">
            <McpAuditSection />
          </LayoutComposer.Entry>
        </>
      ),
    }}
  />
)

export const config = defineRouteConfig({
  label: "MCP server",
  icon: Sparkles,
})

export const handle = {
  breadcrumb: () => "MCP server",
}

export default McpSettingsPage

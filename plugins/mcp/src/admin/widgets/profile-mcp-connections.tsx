import { defineWidgetConfig } from "@medusajs/admin-sdk"
import { MyMcpConnectionsSection } from "../features/mcp-connections/components/my-mcp-connections-section"

const ProfileMcpConnectionsWidget = () => <MyMcpConnectionsSection />

export const config = defineWidgetConfig({
  zone: "profile.details.after",
})

export default ProfileMcpConnectionsWidget

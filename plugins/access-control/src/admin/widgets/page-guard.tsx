import { defineWidgetConfig } from "@medusajs/admin-sdk"
import { installPageGuard } from "../lib/page-guard"


installPageGuard()

const PageGuard = () => null

export const config = defineWidgetConfig({
  zone: "login.after",
})

export default PageGuard

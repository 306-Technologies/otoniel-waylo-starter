import * as panel from "@/lib/data/server/sign-in-panel"
import { createServerFn } from "@tanstack/react-start"

const getSignInPanelFn = createServerFn({ method: "GET" }).handler(() =>
  panel.getSignInPanel()
)

export const getSignInPanel = () => getSignInPanelFn()

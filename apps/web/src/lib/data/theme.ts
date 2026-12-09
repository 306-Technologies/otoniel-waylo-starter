import * as theme from "@/lib/data/server/theme"
import { createServerFn } from "@tanstack/react-start"

const getThemeFn = createServerFn({ method: "GET" }).handler(() =>
  theme.getTheme(),
)

export const getTheme = () => getThemeFn()

import * as settings from "@/lib/data/server/b2b-settings"
import { createServerFn } from "@tanstack/react-start"

const retrieveStoreSettingsFn = createServerFn({
  method: "GET",
  strict: { output: false },
}).handler(() => settings.retrieveStoreSettings())

export const retrieveStoreSettings = () => retrieveStoreSettingsFn()

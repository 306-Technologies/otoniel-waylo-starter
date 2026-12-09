import * as regions from "@/lib/data/server/regions"
import { createServerFn } from "@tanstack/react-start"

const listRegionsFn = createServerFn({
  method: "GET",
  strict: { output: false },
}).handler(() => regions.listRegions())

const getRegionFn = createServerFn({ method: "GET", strict: { output: false } })
  .validator((countryCode: string) => countryCode)
  .handler(({ data }) => regions.getRegion(data))

export const listRegions = () => listRegionsFn()

export const getRegion = (countryCode: string) =>
  getRegionFn({ data: countryCode })

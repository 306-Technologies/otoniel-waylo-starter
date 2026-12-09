import { createSelectFilter } from "@waylo-commerce/admin-ui"
import { guideFor } from "../platforms"
import type { ImportPlatform } from "../types"

export const IMPORT_PLATFORMS: ImportPlatform[] = [
  "shopify",
  "woocommerce",
  "bigcommerce",
  "magento",
  "wix",
  "opencart",
  "waylo",
]

// Labels match the table's "From" column. Only filters `GET /admin/imports` accepts.
export const importFilters = [
  createSelectFilter(
    "platform",
    "From",
    IMPORT_PLATFORMS.map((platform) => ({
      label: guideFor(platform).label,
      value: platform,
    })),
  ),
]

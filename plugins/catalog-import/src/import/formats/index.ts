import type { ImportPlatform } from "@waylo-commerce/types"
import type { PlatformFormat } from "../types"
import { bigcommerce } from "./bigcommerce"
import { magento } from "./magento"
import { opencart } from "./opencart"
import { shopify } from "./shopify"
import { waylo } from "./waylo"
import { wix } from "./wix"
import { woocommerce } from "./woocommerce"

export const FORMATS: Partial<Record<ImportPlatform, PlatformFormat>> = {
  shopify,
  bigcommerce,
  magento,
  woocommerce,
  wix,
  opencart,
  waylo,
}

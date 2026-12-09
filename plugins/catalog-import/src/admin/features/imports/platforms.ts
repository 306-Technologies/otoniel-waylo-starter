import type { ImportPlatform } from "./types"

export type PlatformGuide = {
  // A card in the wizard. Several cards can share one import format: Craft Commerce uses the custom CSV.
  id: string
  platform: ImportPlatform
  label: string
  steps: string[]
  imagePaths?: string
}

// Where the merchant gets the file each converter expects (ADR 0022).
export const PLATFORM_GUIDES: PlatformGuide[] = [
  {
    id: "shopify",
    platform: "shopify",
    label: "Shopify",
    steps: ["Products → Export → All products, Plain CSV."],
  },
  {
    id: "woocommerce",
    platform: "woocommerce",
    label: "WooCommerce",
    steps: ["Products → All Products → Export, all columns."],
  },
  {
    id: "bigcommerce",
    platform: "bigcommerce",
    label: "BigCommerce",
    steps: ["Products → Export → Bulk Edit template."],
  },
  {
    id: "magento",
    platform: "magento",
    label: "Magento",
    imagePaths: "https://your-old-store.com/media/catalog/product/",
    steps: ["System → Data Transfer → Export, entity Products, CSV.", "Add your store's image base URL."],
  },
  {
    id: "wix",
    platform: "wix",
    label: "Wix",
    steps: ["Store Products → More Actions → Export."],
  },
  {
    id: "opencart",
    platform: "opencart",
    label: "OpenCart",
    imagePaths: "https://your-old-store.com/image/",
    steps: [
      "Export products with the Export/Import Tool.",
      "Save the Products sheet as CSV UTF-8.",
    ],
  },
  {
    id: "craft",
    platform: "waylo",
    label: "Craft Commerce",
    steps: ["Export variants as CSV, one row each.", "Map title, SKU, price and stock after uploading."],
  },
  {
    id: "waylo",
    platform: "waylo",
    label: "Custom CSV",
    steps: ["Use the template, or any CSV with one row per variant.", "Map your columns after uploading."],
  },
]

export const guideFor = (platform: ImportPlatform): PlatformGuide =>
  PLATFORM_GUIDES.find((guide) => guide.id === platform) ?? PLATFORM_GUIDES[PLATFORM_GUIDES.length - 1]

export const guideById = (id: string): PlatformGuide | null => PLATFORM_GUIDES.find((guide) => guide.id === id) ?? null

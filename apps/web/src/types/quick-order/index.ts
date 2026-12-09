import type { StoreApiComponents } from "@waylo-commerce/types"

export type QuickOrderLine = StoreApiComponents["schemas"]["QuickOrderLine"]
export type QuickOrderRowError = StoreApiComponents["schemas"]["QuickOrderRowError"]
export type QuickOrderLookup = StoreApiComponents["schemas"]["QuickOrderLookup"]
export type ReorderSkippedLine = StoreApiComponents["schemas"]["ReorderSkippedLine"]

export type QuickOrderRowInput = { sku: string; quantity: number }

export type ReorderResult = { cart_id: string; added: number; skipped: ReorderSkippedLine[] }

import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { sdk } from "../../lib/sdk"
import { importsApi } from "./api"
import { importKeys } from "./query-keys"
import type { ImportPlatform, ListImportProductsQuery, ListImportsQuery } from "./types"

const POLL_MS = 2000

export function useImports(query: ListImportsQuery) {
  return useQuery({
    queryKey: importKeys.list(query),
    queryFn: () => importsApi.list(query),
    placeholderData: keepPreviousData,
  })
}

// Polls while the import runs, so progress and the report update on their own.
export function useImport(id: string) {
  return useQuery({
    queryKey: importKeys.detail(id),
    queryFn: () => importsApi.retrieve(id),
    refetchInterval: (query) => (query.state.data?.import.status === "running" ? POLL_MS : false),
  })
}

export function useImportProducts(id: string, query: ListImportProductsQuery, running: boolean) {
  return useQuery({
    queryKey: importKeys.productList(id, query),
    queryFn: () => importsApi.products(id, query),
    placeholderData: keepPreviousData,
    refetchInterval: running ? POLL_MS : false,
  })
}

// One product with everything read from the file, for the product drawer.
export function useImportProduct(id: string, productId: string | null, running: boolean) {
  return useQuery({
    queryKey: importKeys.product(id, productId ?? ""),
    queryFn: () => importsApi.product(id, productId ?? ""),
    enabled: productId !== null,
    refetchInterval: running ? POLL_MS : false,
  })
}

export function useImportFormats() {
  return useQuery({
    queryKey: importKeys.formats(),
    queryFn: () => importsApi.formats(),
    staleTime: Infinity,
  })
}

// The mapping of the newest import from a platform, offered for the next file.
export function useLastMapping(platform: ImportPlatform | null) {
  return useQuery({
    queryKey: [...importKeys.lists(), "last-mapping", platform],
    queryFn: async () => {
      const { imports } = await importsApi.list({ limit: 1, platform: platform ? [platform] : [] })
      return imports[0] ?? null
    },
    enabled: platform !== null,
  })
}

export function useImportSettingsOptions() {
  return useQuery({
    queryKey: [...importKeys.all, "settings-options"],
    queryFn: async () => {
      const [{ stores }, { sales_channels }, { stock_locations }] = await Promise.all([
        sdk.admin.store.list({ fields: "supported_currencies.currency_code,supported_currencies.is_default" }),
        sdk.admin.salesChannel.list({ limit: 100, fields: "id,name" }),
        sdk.admin.stockLocation.list({ limit: 100, fields: "id,name" }),
      ])
      return {
        currencies: stores[0]?.supported_currencies ?? [],
        salesChannels: sales_channels,
        stockLocations: stock_locations,
      }
    },
  })
}

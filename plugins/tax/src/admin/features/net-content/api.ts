import { sdk } from "../../lib/sdk"
import type { UpsertVariantMeasure, VariantMeasure } from "./types"

const path = (variantId: string) => `/admin/product-variants/${encodeURIComponent(variantId)}/net-content`

export const netContentApi = {
  retrieve: (variantId: string) => sdk.client.fetch<{ variant_measure: VariantMeasure | null }>(path(variantId)),
  upsert: (variantId: string, body: UpsertVariantMeasure) =>
    sdk.client.fetch<{ variant_measure: VariantMeasure }>(path(variantId), { method: "POST", body }),
  remove: (variantId: string) => sdk.client.fetch(path(variantId), { method: "DELETE" }),
}

import type { SlotRequest } from "@waylo-commerce/ai-slots/slots"
import { SparklesIcon } from "lucide-react"
import { useEffect, useState } from "react"

import { getAiSlot, trackAiSlotEvent } from "@/lib/data/ai-slots"
import type { AiSlotResult } from "@/lib/data/server/ai-slots"
import ProductPreview from "@/modules/products/components/product-preview"
import { useParams } from "@tanstack/react-router"

type SlotProps = {
  slot: SlotRequest
  compact?: boolean
}

const parseSlot = (key: string): SlotRequest => JSON.parse(key)

// Loads after the page with a placeholder, so Waylo AI never holds up rendering, and any failure stays inside the
// slot.
export default function AiSlot({ slot, compact = false }: SlotProps) {
  const { countryCode = "" } = useParams({ strict: false })
  const [result, setResult] = useState<AiSlotResult | null>(null)
  const { placement } = slot
  const slotKey = JSON.stringify(slot)

  useEffect(() => {
    let active = true
    getAiSlot({ countryCode, slot: parseSlot(slotKey) })
      .then((loaded) => {
        if (!active) {
          return
        }
        setResult(loaded)
        if (loaded.state.status === "ready") {
          void trackAiSlotEvent({
            countryCode,
            event: {
              type: "impression",
              placement,
              tracking_id: loaded.state.render.tracking_id,
              product_ids: loaded.state.render.product_ids,
            },
          })
        }
      })
      .catch(() => {
        if (active) {
          setResult({ state: { status: "error", reason: "unavailable" }, products: [], region: null })
        }
      })
    return () => {
      active = false
    }
  }, [placement, countryCode, slotKey])

  const testId = `ai-slot-${placement}`

  if (!result) {
    return compact ? null : <div className="h-24 animate-pulse rounded-3xl bg-muted" data-testid={testId} aria-hidden />
  }

  const { state, products, region } = result

  if (state.status === "setup") {
    return compact ? null : (
      <div
        className="rounded-3xl border border-dashed border-border p-6 text-sm text-muted-foreground"
        data-testid={testId}
        data-state="setup"
      >
        <span className="inline-flex items-center gap-2">
          <SparklesIcon aria-hidden size={16} />
          Waylo AI isn’t set up yet. Recommendations show here once the store adds its Waylo AI key.
        </span>
      </div>
    )
  }

  if (state.status === "error") {
    return compact ? null : (
      <div className="rounded-3xl bg-muted p-6 text-sm text-muted-foreground" data-testid={testId} data-state="error">
        Recommendations are unavailable right now.
      </div>
    )
  }

  if (compact || !region || !products.length) {
    return null
  }

  return (
    <section className="flex flex-col gap-4 rounded-3xl bg-card p-6 text-card-foreground" data-testid={testId} data-state="ready">
      {state.render.title && <h2 className="heading-subsection">{state.render.title}</h2>}
      <ul className="grid grid-cols-2 gap-4 small:grid-cols-4">
        {products.map((product) => (
          <li
            key={product.id}
            onClickCapture={() =>
              void trackAiSlotEvent({
                countryCode,
                event: { type: "click", placement, tracking_id: state.render.tracking_id, product_id: product.id },
              })
            }
          >
            <ProductPreview product={product} region={region} />
          </li>
        ))}
      </ul>
    </section>
  )
}

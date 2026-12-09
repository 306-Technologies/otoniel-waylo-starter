import { WayloAiKeyError } from "./errors.ts"
import type { SlotContext, SlotEvent, SlotRender, SlotState } from "./slots.ts"

export interface WayloAiClient {
  render(context: SlotContext): Promise<SlotRender>
  track(event: SlotEvent): Promise<void>
}

export type ResolveSlotInput = {
  key: string | undefined
  createClient: (key: string) => WayloAiClient
  context: SlotContext
  timeoutMs: number
  onKeyError?: (error: WayloAiKeyError) => void
}

class SlotTimeout extends Error {}

// Never throws: a slot must not break the page. No key is the setup state; a refused key also calls `onKeyError`
// so the merchant hears about it.
export async function resolveSlot(input: ResolveSlotInput): Promise<SlotState> {
  if (!input.key) {
    return { status: "setup" }
  }
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new SlotTimeout()), input.timeoutMs)
  })
  try {
    const render = await Promise.race([input.createClient(input.key).render(input.context), timeout])
    return { status: "ready", render }
  } catch (error) {
    if (error instanceof WayloAiKeyError) {
      input.onKeyError?.(error)
      return { status: "error", reason: "invalid_key" }
    }
    return { status: "error", reason: error instanceof SlotTimeout ? "timeout" : "unavailable" }
  } finally {
    clearTimeout(timer)
  }
}

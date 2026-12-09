import * as aiSlots from "@/lib/data/server/ai-slots"
import type { SlotEvent } from "@waylo-commerce/ai-slots/slots"
import { createServerFn } from "@tanstack/react-start"

const getAiSlotFn = createServerFn({
  method: "POST",
  strict: { output: false },
})
  .validator((data: aiSlots.AiSlotRequest) => data)
  .handler(({ data }) => aiSlots.getAiSlot(data))

const trackAiSlotEventFn = createServerFn({
  method: "POST",
  strict: { output: false },
})
  .validator((data: { event: SlotEvent; countryCode: string }) => data)
  .handler(({ data }) => aiSlots.trackAiSlotEvent(data))

export const getAiSlot = (data: aiSlots.AiSlotRequest) => getAiSlotFn({ data })
export const trackAiSlotEvent = (data: { event: SlotEvent; countryCode: string }) => trackAiSlotEventFn({ data })

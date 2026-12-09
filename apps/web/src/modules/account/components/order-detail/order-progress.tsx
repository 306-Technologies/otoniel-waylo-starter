import { orderStatusKey } from "@/lib/util/order-filters"
import type { HttpTypes } from "@medusajs/types"
import { cn } from "@waylo-commerce/ui/lib/utils"
import { formatDateAndTime } from "@waylo-commerce/utils"
import { CheckIcon, XIcon } from "lucide-react"

export type StepState = "done" | "current" | "todo" | "canceled"
type Step = { label: string; detail: string; state: StepState }

/** The first date any fulfillment reached a stage, if one has. */
const firstDate = (
  order: HttpTypes.StoreOrder,
  stage: "shipped_at" | "delivered_at"
) => {
  const dates = (order.fulfillments ?? [])
    .map((fulfillment) => fulfillment[stage])
    .filter((date): date is NonNullable<typeof date> => !!date)
    .map((date) => new Date(date).getTime())
  return dates.length ? formatDateAndTime(Math.min(...dates)) : null
}

const steps = (order: HttpTypes.StoreOrder): Step[] => {
  const placed: Step = {
    label: "Placed",
    detail: formatDateAndTime(order.created_at ?? new Date()),
    state: "done",
  }
  const status = orderStatusKey(order)
  if (status === "canceled") {
    return [
      placed,
      { label: "Canceled", detail: "Not shipped", state: "canceled" },
    ]
  }

  // 0 processing, 1 shipped, 2 delivered.
  const reached = ["processing", "shipped", "delivered"].indexOf(status)

  return [
    placed,
    {
      label: "Processing",
      detail: reached > 0 ? "Packed" : "Being packed",
      state: reached > 0 ? "done" : "current",
    },
    {
      label: "Shipped",
      detail: firstDate(order, "shipped_at") ?? "Not yet",
      state: reached > 0 ? "done" : "todo",
    },
    {
      label: "Delivered",
      detail:
        firstDate(order, "delivered_at") ??
        (reached === 1 ? "On its way" : "Not yet"),
      state: reached === 2 ? "done" : reached === 1 ? "current" : "todo",
    },
  ]
}

export const StepMarker = ({ state }: { state: StepState }) => {
  switch (state) {
    case "done":
      return (
        <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-foreground text-background">
          <CheckIcon aria-hidden size={11} strokeWidth={3} />
        </span>
      )
    case "current":
      return (
        <span className="flex size-5 shrink-0 items-center justify-center rounded-full border-2 border-primary">
          <span className="size-2 rounded-full bg-primary" />
        </span>
      )
    case "canceled":
      return (
        <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-destructive text-background">
          <XIcon aria-hidden size={11} strokeWidth={3} />
        </span>
      )
    default:
      return <span className="size-5 shrink-0 rounded-full bg-muted" />
  }
}

/** Where the order is: placed, packed, shipped, delivered (Figma "Card/Progress"). */
const OrderProgress = ({ order }: { order: HttpTypes.StoreOrder }) => {
  const list = steps(order)

  return (
    <section className="overflow-x-auto rounded-3xl bg-card px-6 py-5 text-card-foreground">
      <ol className="flex min-w-[36rem] gap-2" aria-label="Order progress">
        {list.map((step, index) => (
          <li
            key={step.label}
            className="flex flex-1 flex-col gap-2"
            aria-current={step.state === "current" ? "step" : undefined}
          >
            <span className="flex items-center gap-2">
              <StepMarker state={step.state} />
              {index < list.length - 1 && (
                <span
                  className={cn(
                    "h-0.5 flex-1",
                    step.state === "done" ? "bg-foreground" : "bg-border"
                  )}
                />
              )}
            </span>
            <span
              className={cn(
                "text-sm",
                step.state === "todo"
                  ? "font-medium text-muted-foreground"
                  : "font-semibold"
              )}
            >
              {step.label}
            </span>
            <span className="text-xs text-muted-foreground">{step.detail}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}

export default OrderProgress

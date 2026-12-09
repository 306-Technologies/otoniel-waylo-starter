import { Heading } from "@waylo-commerce/ui/components/heading"
import { Text } from "@waylo-commerce/ui/components/text"
import { FEATURES } from "@/lib/features"
import QuickOrderForm from "@/modules/quick-order/components/quick-order-form"
import AiSlot from "@/modules/ai-slots/ai-slot"
import { createFileRoute, notFound } from "@tanstack/react-router"

export const Route = createFileRoute("/$countryCode/_main/account/_dashboard/quick-order")({
  beforeLoad: ({ context }) => {
    if (!FEATURES.quickOrder || !context.catalogAccess.canOrder) {
      throw notFound()
    }
  },
  head: () => ({
    meta: [
      { title: "Quick order" },
      { name: "description", content: "Order by SKU or from a CSV file." },
    ],
  }),
  component: QuickOrder,
})

function QuickOrder() {
  return (
    <div className="w-full flex flex-col gap-y-4">
      <Heading>Quick order</Heading>
      <Text className="text-muted-foreground">
        Type the SKUs you need or upload a CSV. Check the items, then add them to your cart in one go. Prices are
        for one unit; your cart applies volume prices.
      </Text>
      <QuickOrderForm />
      <AiSlot slot={{ placement: "quick_order", skus: [] }} />
    </div>
  )
}

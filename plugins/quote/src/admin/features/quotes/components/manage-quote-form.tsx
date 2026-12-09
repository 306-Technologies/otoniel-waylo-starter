import {
  RouteFocusModal,
  StackedFocusModal,
  useRouteModal,
  useStackedModal,
} from "@medusajs/dashboard/components"
import { getStylizedAmount } from "@medusajs/dashboard/lib"
import { Button, Heading, Text, toast } from "@medusajs/ui"
import { useMemo, useState } from "react"
import { useAddQuoteItems } from "../mutations"
import { useQuotePreview } from "../queries"
import type { AdminQuote } from "../types"
import { AddItemsTable } from "./add-items-table"
import { ManageItem } from "./manage-item"

const ADD_ITEMS = "add-quote-items"

// From the B2B Starter's manage screen: edits go to the quote's native order
// edit and reach the buyer when the merchant sends the quote.
export const ManageQuoteForm = ({ quote }: { quote: AdminQuote }) => {
  const { handleSuccess } = useRouteModal()
  const { setIsOpen } = useStackedModal()
  const order = quote.draft_order
  const { data, isLoading } = useQuotePreview(order.id)
  const add = useAddQuoteItems(order.id)
  const [selected, setSelected] = useState<string[]>([])
  const originals = useMemo(
    () => new Map(order.items.map((item) => [item.id, item])),
    [order]
  )
  const preview = data?.order

  const addSelected = async () => {
    try {
      await add.mutateAsync({
        items: selected.map((variant_id) => ({ variant_id, quantity: 1 })),
      })
      setSelected([])
      setIsOpen(ADD_ITEMS, false)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't add items")
    }
  }

  return (
    <div className="flex h-full flex-col">
      <RouteFocusModal.Header />
      <RouteFocusModal.Body className="flex size-full justify-center overflow-y-auto">
        <div className="mt-16 w-[720px] max-w-full px-4 md:p-0">
          <div className="mb-3 flex items-center justify-between">
            <Heading level="h1">Edit quote #{order.display_id}</Heading>
            <StackedFocusModal id={ADD_ITEMS}>
              <StackedFocusModal.Trigger asChild>
                <Button size="small" variant="secondary">
                  Add items
                </Button>
              </StackedFocusModal.Trigger>
              <StackedFocusModal.Content>
                <StackedFocusModal.Header />
                <StackedFocusModal.Body className="overflow-y-auto">
                  <AddItemsTable onSelectionChange={setSelected} />
                </StackedFocusModal.Body>
                <StackedFocusModal.Footer>
                  <div className="flex w-full items-center justify-end gap-x-2">
                    <StackedFocusModal.Close asChild>
                      <Button size="small" variant="secondary">
                        Cancel
                      </Button>
                    </StackedFocusModal.Close>
                    <Button
                      size="small"
                      disabled={!selected.length}
                      isLoading={add.isPending}
                      onClick={addSelected}
                    >
                      Add
                    </Button>
                  </div>
                </StackedFocusModal.Footer>
              </StackedFocusModal.Content>
            </StackedFocusModal>
          </div>
          {isLoading || !preview ? (
            <Text size="small" className="text-ui-fg-subtle">
              Loading…
            </Text>
          ) : (
            <>
              {preview.items.map((item) => (
                <ManageItem
                  key={`${item.id}-${item.quantity}-${item.unit_price}`}
                  item={item}
                  original={originals.get(item.id)}
                  orderId={order.id}
                  currencyCode={order.currency_code}
                />
              ))}
              <div className="mt-8 border-y border-dotted py-4">
                <div className="mb-2 flex items-center justify-between">
                  <Text size="small" className="text-ui-fg-subtle">
                    Original total
                  </Text>
                  <Text size="small">
                    {getStylizedAmount(order.total, order.currency_code)}
                  </Text>
                </div>
                <div className="flex items-center justify-between">
                  <Text size="small" className="text-ui-fg-subtle">
                    Quoted total
                  </Text>
                  <Text size="small">
                    {getStylizedAmount(Number(preview.total), order.currency_code)}
                  </Text>
                </div>
              </div>
            </>
          )}
        </div>
      </RouteFocusModal.Body>
      <RouteFocusModal.Footer>
        <div className="flex w-full items-center justify-end gap-x-2">
          <Button size="small" onClick={() => handleSuccess()}>
            Done
          </Button>
        </div>
      </RouteFocusModal.Footer>
    </div>
  )
}

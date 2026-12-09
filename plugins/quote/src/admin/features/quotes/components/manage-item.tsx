import { ActionMenu, Thumbnail } from "@medusajs/dashboard/components"
import { getNativeSymbol, getStylizedAmount } from "@medusajs/dashboard/lib"
import { ArrowUturnLeft, XCircle } from "@medusajs/icons"
import { Badge, CurrencyInput, Input, Text, toast } from "@medusajs/ui"
import { useRef } from "react"
import { itemChanges } from "../item-changes"
import { useRemoveQuoteItemAction, useUpdateQuoteItem } from "../mutations"
import type { QuoteOrderItem, QuotePreviewItem, UpdateQuoteItemBody } from "../types"

const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : "Couldn't update item"

// One line in the edit-items modal. Every change is staged on the quote's
// order edit as soon as a field loses focus.
export const ManageItem = ({
  item,
  original,
  orderId,
  currencyCode,
}: {
  item: QuotePreviewItem
  original?: QuoteOrderItem
  orderId: string
  currencyCode: string
}) => {
  const update = useUpdateQuoteItem(orderId)
  // The parsed price from the currency input, so locale separators and an
  // emptied field never become a wrong price.
  const unitPrice = useRef<number | undefined>(Number(item.unit_price))
  const removeAction = useRemoveQuoteItemAction(orderId)
  const { addAction, updateAction, isAdded, isRemoved, isUpdated } = itemChanges(item)

  const save = async (body: UpdateQuoteItemBody) => {
    try {
      await update.mutateAsync({ itemId: item.id, actionId: addAction?.id, body })
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  const undo = async (actionId: string) => {
    try {
      await removeAction.mutateAsync(actionId)
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  const remove = () =>
    addAction ? undo(addAction.id) : save({ quantity: 0 })

  return (
    <div className="bg-ui-bg-subtle shadow-elevation-card-rest my-2 rounded-xl">
      <div className="flex flex-col gap-3 p-3 md:flex-row md:items-center">
        <div className="flex flex-1 items-center gap-x-3">
          <Thumbnail src={item.thumbnail} />
          <div className="flex flex-col">
            <Text size="small" weight="plus">
              {item.title}
              {item.variant_sku ? ` (${item.variant_sku})` : ""}
            </Text>
            <Text size="small" className="text-ui-fg-subtle">
              {item.product_title}
            </Text>
          </div>
          {isAdded && (
            <Badge size="2xsmall" rounded="full" color="blue">
              New
            </Badge>
          )}
          {isRemoved ? (
            <Badge size="2xsmall" rounded="full" color="red">
              Removed
            </Badge>
          ) : (
            isUpdated && (
              <Badge size="2xsmall" rounded="full" color="orange">
                Modified
              </Badge>
            )
          )}
        </div>
        <div className="flex items-center gap-x-2">
          <Input
            aria-label="Quantity"
            className="w-[72px]"
            type="number"
            min={1}
            defaultValue={Number(item.quantity)}
            disabled={isRemoved}
            onBlur={(event) => {
              const quantity = Number(event.target.value)
              if (quantity > 0 && quantity !== Number(item.quantity)) {
                save({ quantity })
              }
            }}
          />
          <div className="w-[140px]">
            <CurrencyInput
              aria-label="Unit price"
              symbol={getNativeSymbol(currencyCode)}
              code={currencyCode}
              defaultValue={Number(item.unit_price)}
              disabled={isRemoved}
              onValueChange={(_value, _name, values) => {
                unitPrice.current = values?.float ?? undefined
              }}
              onBlur={() => {
                const price = unitPrice.current
                if (price !== undefined && price !== Number(item.unit_price)) {
                  save({ quantity: Number(item.quantity), unit_price: price })
                }
              }}
            />
          </div>
          <div className="flex min-w-[96px] flex-col items-end">
            <Text size="small">
              {getStylizedAmount(Number(item.total), currencyCode)}
            </Text>
            {original && original.total !== Number(item.total) && (
              <Text size="xsmall" className="text-ui-fg-muted line-through">
                {getStylizedAmount(original.total ?? 0, currencyCode)}
              </Text>
            )}
          </div>
          <ActionMenu
            groups={[
              {
                actions: [
                  isRemoved && updateAction
                    ? {
                        label: "Undo",
                        icon: <ArrowUturnLeft />,
                        onClick: () => undo(updateAction.id),
                      }
                    : { label: "Remove", icon: <XCircle />, onClick: remove },
                ],
              },
            ]}
          />
        </div>
      </div>
    </div>
  )
}

import { toast } from "@waylo-commerce/ui/components/toaster"
import { CircleXIcon } from "lucide-react"
import { createQuote } from "@/lib/data/quotes"
import { convertToLocale } from "@/lib/util/money"
import { HttpTypes } from "@medusajs/types"
import Button from "@/modules/common/components/button"
import { DialogPrimitive as Dialog } from "@waylo-commerce/ui/components/dialog"
import { useNavigate, useParams } from "@tanstack/react-router"
import { useState } from "react"

type QuoteCart = Pick<HttpTypes.StoreCart, "currency_code" | "total"> & {
  items?: HttpTypes.StoreCartLineItem[] | null
}

export const RequestQuoteConfirmation = ({
  children,
  cart,
}: {
  children: React.ReactNode
  cart?: QuoteCart | null
}) => {
  const [requesting, setRequesting] = useState(false)
  const [open, setOpen] = useState(false)
  const { countryCode } = useParams({ strict: false })
  const navigate = useNavigate()

  const handleCreateQuoteRequest = async () => {
    setRequesting(true)

    try {
      const { quote } = await createQuote()

      navigate({ href: `/${countryCode}/account/quotes/details/${quote.id}` })
    } catch (error) {
      setRequesting(false)
      toast.error(
        error instanceof Error ? error.message : "Couldn't request a quote."
      )
    }

    setOpen(false)
    setRequesting(false)
  }

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>{children}</Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="bg-black/50 data-[state=open]:animate-overlayShow fixed inset-0 z-[75]" />
        <Dialog.Content className="z-[100] data-[state=open]:animate-contentShow fixed top-[50%] left-[50%] max-h-[85vh] w-[90vw] max-w-[450px] translate-x-[-50%] translate-y-[-50%] rounded-[6px] bg-card p-[25px] shadow-[hsl(206_22%_7%_/_35%)_0px_10px_38px_-10px,_hsl(206_22%_7%_/_20%)_0px_10px_20px_-15px] focus:outline-none">
          <Dialog.Title className="text-lg mb-6 flex justify-between">
            Submit request for quote
            <Dialog.Close asChild>
              <CircleXIcon
                size={16}
                className="text-violet11 hover:bg-violet4 focus:shadow-violet7 inline-flex appearance-none items-center justify-center rounded-full focus:shadow-[0_0_0_2px] outline-none cursor-pointer"
              />
            </Dialog.Close>
          </Dialog.Title>

          <div className="flex flex-col gap-y-4">
            <p>
              You are about to request a quote for this cart. The seller will
              review the prices and send the quote back to you. Once you submit,
              this cart can&apos;t be checked out and you start a new one.
            </p>
            {cart?.items && cart.items.length > 0 && (
              <div className="flex flex-col border border-border rounded-md text-sm">
                <ul className="max-h-60 overflow-y-auto divide-y divide-border">
                  {cart.items.map((item) => (
                    <li
                      key={item.id}
                      className="flex justify-between gap-x-4 px-3 py-2"
                    >
                      <div className="flex flex-col min-w-0">
                        <span className="truncate text-foreground">
                          {item.product_title ?? item.title}
                        </span>
                        <span className="text-muted-foreground">
                          {item.variant_title ? `${item.variant_title} · ` : ""}
                          {item.quantity} ×{" "}
                          {convertToLocale({
                            amount: item.unit_price,
                            currency_code: cart.currency_code,
                          })}
                        </span>
                      </div>
                      <span className="shrink-0 text-foreground">
                        {convertToLocale({
                          amount: item.total ?? item.unit_price * item.quantity,
                          currency_code: cart.currency_code,
                        })}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="flex justify-between px-3 py-2 border-t border-border font-medium text-foreground">
                  <span>Cart total</span>
                  <span>
                    {convertToLocale({
                      amount: cart.total ?? 0,
                      currency_code: cart.currency_code,
                    })}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="mt-[25px] flex justify-end gap-x-2">
            <Dialog.Close asChild>
              <Button variant="secondary" disabled={requesting}>
                Cancel
              </Button>
            </Dialog.Close>

            <Button onClick={handleCreateQuoteRequest} isLoading={requesting}>
              Submit
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

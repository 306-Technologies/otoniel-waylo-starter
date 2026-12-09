import { CircleXIcon } from "lucide-react"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { DialogPrimitive as Dialog } from "@waylo-commerce/ui/components/dialog"

export const RequestQuotePrompt = ({
  children,
  signedIn = false,
}: {
  children: React.ReactNode
  signedIn?: boolean
}) => (
  <Dialog.Root>
    <Dialog.Trigger asChild>{children}</Dialog.Trigger>

    <Dialog.Portal>
      <Dialog.Overlay className="bg-black/50 data-[state=open]:animate-overlayShow fixed inset-0 z-[75]" />
      <Dialog.Content className="z-[100] data-[state=open]:animate-contentShow fixed top-[50%] left-[50%] max-h-[85vh] w-[90vw] max-w-[450px] translate-x-[-50%] translate-y-[-50%] rounded-[6px] bg-card p-[25px] shadow-[hsl(206_22%_7%_/_35%)_0px_10px_38px_-10px,_hsl(206_22%_7%_/_20%)_0px_10px_20px_-15px] focus:outline-none text-sm leading-5">
        <Dialog.Title className="flex justify-between font-sans text-base leading-6 font-medium text-foreground">
          Request a quote
          <Dialog.Close asChild>
            <CircleXIcon
              size={16}
              className="text-violet11 hover:bg-violet4 focus:shadow-violet7 inline-flex appearance-none items-center justify-center rounded-full focus:shadow-[0_0_0_2px] outline-none cursor-pointer"
            />
          </Dialog.Close>
        </Dialog.Title>

        <div className="p-1">
          <ol className="list-decimal ml-8 my-5">
            {!signedIn && (
              <li>
                <Dialog.Close asChild>
                  <LocalizedClientLink
                    className="text-accent-foreground cursor-pointer"
                    href="/account"
                  >
                    Log in
                  </LocalizedClientLink>
                </Dialog.Close>
                {" or "}
                <Dialog.Close>
                  <LocalizedClientLink
                    className="text-accent-foreground cursor-pointer"
                    href="/account"
                  >
                    create an account
                  </LocalizedClientLink>
                </Dialog.Close>
              </li>
            )}
            <li>Add products to your cart</li>
            <li>
              Open cart & click {'"'}Request a quote{'"'}
            </li>
          </ol>

          <p>We will then get back to you as soon as possible over email</p>
        </div>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>
)

import { Button } from "@waylo-commerce/ui/components/button"
import { XIcon } from "lucide-react"
import { DialogPrimitive as Dialog } from "@waylo-commerce/ui/components/dialog"
import { useState } from "react"

export const PromptModal = ({
  title,
  description,
  handleAction,
  children,
  isLoading,
}: {
  title: string
  description: string
  handleAction: () => void
  children: React.ReactNode
  isLoading: boolean
}) => {
  const [open, setOpen] = useState(false)

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>{children}</Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="bg-black/50 data-[state=open]:animate-overlayShow fixed inset-0 z-[75]" />
        <Dialog.Content className="z-[100] data-[state=open]:animate-contentShow fixed top-[50%] left-[50%] max-h-[85vh] w-[90vw] max-w-[450px] translate-x-[-50%] translate-y-[-50%] rounded-[6px] bg-white p-[25px] shadow-[hsl(206_22%_7%_/_35%)_0px_10px_38px_-10px,_hsl(206_22%_7%_/_20%)_0px_10px_20px_-15px] focus:outline-none text-sm leading-5">
          <Dialog.Title className="font-sans text-base leading-6 font-medium text-foreground">
            {title}
          </Dialog.Title>

          <Dialog.Description className="py-3">
            {description}
          </Dialog.Description>

          <div className="flex gap-x-2 items-end justify-end self-end">
            <Dialog.Close asChild>
              <Button variant="secondary" size="small">
                Cancel
              </Button>
            </Dialog.Close>
            <Button
              isLoading={isLoading}
              size="small"
              onClick={async () => {
                await handleAction()

                setOpen(false)
              }}
            >
              Continue
            </Button>
          </div>

          <Dialog.Close asChild>
            <XIcon
              size={16}
              className="text-violet11 hover:bg-violet4 focus:shadow-violet7 absolute top-[12px] right-[10px] inline-flex h-[17px] w-[17px] appearance-none items-center justify-center rounded-full focus:shadow-[0_0_0_2px] outline-none cursor-pointer"
            />
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

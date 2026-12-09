import { Heading } from "@waylo-commerce/ui/components/heading"
import { toast } from "@waylo-commerce/ui/components/toaster"
import { BookmarkIcon } from "lucide-react"
import { type FormEvent, useState } from "react"

import { saveCurrentCart } from "@/lib/data/saved-carts"
import useToggleState from "@/lib/hooks/use-toggle-state"
import Button from "@/modules/common/components/button"
import Input from "@/modules/common/components/input"
import Modal from "@/modules/common/components/modal"

const FOCUS = "outline-none focus-visible:shadow-focus"

const SaveCartButton = ({ disabled }: { disabled: boolean }) => {
  const { state, open, close } = useToggleState(false)
  const [name, setName] = useState("")
  const [isSaving, setIsSaving] = useState(false)

  const handleClose = () => {
    setName("")
    close()
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!name.trim()) {
      return
    }
    setIsSaving(true)
    try {
      await saveCurrentCart(name.trim())
      toast.success(`Saved "${name.trim()}". Find it under Saved carts in your account.`)
      handleClose()
    } catch {
      toast.error("Couldn't save the cart. Try again.")
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={open}
        disabled={disabled}
        className={`inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS}`}
        data-testid="save-cart-button"
      >
        <BookmarkIcon aria-hidden size={15} />
        Save for later
      </button>

      <Modal isOpen={state} close={handleClose} size="small" data-testid="save-cart-modal">
        <Modal.Title>
          <Heading className="font-display mb-2">Save this cart</Heading>
        </Modal.Title>
        <form onSubmit={handleSubmit}>
          <Modal.Body>
            <div className="flex w-full flex-col gap-y-3">
              <p className="text-sm text-muted-foreground">
                Keep these items under a name, add to them over time and check out later. You’ll start a new cart.
              </p>
              <Input
                label="Cart name"
                name="name"
                required
                autoFocus
                maxLength={120}
                value={name}
                onChange={(event) => setName(event.target.value)}
                data-testid="save-cart-name-input"
              />
            </div>
          </Modal.Body>
          <Modal.Footer>
            <div className="flex gap-3 mt-6">
              <Button type="button" variant="secondary" onClick={handleClose} className="h-10">
                Cancel
              </Button>
              <Button
                type="submit"
                isLoading={isSaving}
                disabled={!name.trim()}
                className="h-10"
                data-testid="save-cart-submit"
              >
                Save cart
              </Button>
            </div>
          </Modal.Footer>
        </form>
      </Modal>
    </>
  )
}

export default SaveCartButton

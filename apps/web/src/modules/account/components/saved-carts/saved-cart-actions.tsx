import { Button } from "@waylo-commerce/ui/components/button"
import { Switch } from "@waylo-commerce/ui/components/switch"
import { toast } from "@waylo-commerce/ui/components/toaster"
import { useState } from "react"

import { copySavedCart, deleteSavedCart, openSavedCart, updateSavedCart } from "@/lib/data/saved-carts"
import type { SavedCart } from "@/types/saved-cart"
import { useNavigate, useParams } from "@tanstack/react-router"

const SavedCartActions = ({ savedCart, inCompany }: { savedCart: SavedCart; inCompany: boolean }) => {
  const { countryCode = "" } = useParams({ strict: false })
  const navigate = useNavigate()
  const [busy, setBusy] = useState<string | null>(null)

  const run = async (action: string, call: () => Promise<void>, failure: string) => {
    setBusy(action)
    try {
      await call()
    } catch {
      toast.error(failure)
    } finally {
      setBusy(null)
    }
  }

  const open = () =>
    run(
      "open",
      async () => {
        await openSavedCart(savedCart.id)
        await navigate({ href: `/${countryCode}/cart` })
      },
      "Couldn't open this cart."
    )

  const copy = () =>
    run(
      "copy",
      async () => {
        const added = await copySavedCart({ id: savedCart.id, countryCode })
        toast.success(`Added ${added} item${added === 1 ? "" : "s"} to your cart.`)
      },
      "Couldn't add these items to your cart."
    )

  const share = (shared: boolean) =>
    run(
      "share",
      async () => {
        await updateSavedCart({ id: savedCart.id, shared })
      },
      "Couldn't change sharing. Sharing needs permission to buy for your company."
    )

  const remove = () =>
    run(
      "delete",
      async () => {
        await deleteSavedCart(savedCart.id)
        toast.success(`Deleted "${savedCart.name}".`)
      },
      "Couldn't delete this cart."
    )

  return (
    <div className="flex flex-wrap items-center gap-2">
      {savedCart.is_owner && inCompany && (
        <label className="mr-2 flex items-center gap-2 text-sm text-muted-foreground">
          <Switch
            checked={savedCart.shared}
            disabled={busy !== null}
            onCheckedChange={(checked) => void share(checked)}
            aria-label="Share with my company"
          />
          Shared
        </label>
      )}
      {savedCart.is_owner ? (
        <Button size="small" variant="secondary" onClick={() => void open()} isLoading={busy === "open"} disabled={busy !== null}>
          Open cart
        </Button>
      ) : (
        <Button size="small" variant="secondary" onClick={() => void copy()} isLoading={busy === "copy"} disabled={busy !== null}>
          Add to my cart
        </Button>
      )}
      {savedCart.is_owner && (
        <Button
          size="small"
          variant="transparent"
          onClick={() => void remove()}
          isLoading={busy === "delete"}
          disabled={busy !== null}
        >
          Delete
        </Button>
      )}
    </div>
  )
}

export default SavedCartActions

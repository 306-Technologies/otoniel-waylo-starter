import { Button } from "@waylo-commerce/ui/components/button"
import { CircleAlertIcon } from "lucide-react"
import { transferCart } from "@/lib/data/customer"
import { useState } from "react"
import { B2BCart, B2BCustomer } from "@/types/global"

function CartMismatchBanner(props: { customer: B2BCustomer; cart: B2BCart }) {
  const { customer, cart } = props
  const [isPending, setIsPending] = useState(false)
  const [actionText, setActionText] = useState("Connect cart")

  if (!customer || !!cart.customer_id) {
    return
  }

  const handleSubmit = async () => {
    try {
      setIsPending(true)
      setActionText("Connecting..")

      await transferCart()
    } catch {
      setActionText("Connect cart")
      setIsPending(false)
    }
  }

  return (
    <div className="flex items-center justify-center small:p-4 p-2 text-center bg-white small:gap-2 gap-1 text-sm mt-2 ">
      <div className="flex flex-col small:flex-row small:gap-2 gap-1 items-center">
        <span className="flex items-center gap-1">
          <CircleAlertIcon size={16} className="inline" />
          Cart is not connected to your account
        </span>

        <span>·</span>

        <Button
          variant="outline"
          size="small"
          disabled={isPending}
          onClick={handleSubmit}
        >
          {actionText}
        </Button>
      </div>
    </div>
  )
}

export default CartMismatchBanner

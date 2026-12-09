import { cn } from "@waylo-commerce/ui/lib/utils"
import { useCart } from "@/lib/context/cart-context"
import Spinner from "@/modules/common/icons/spinner"
import { useState } from "react"

const DeleteButton = ({
  id,
  className,
  disabled,
}: {
  id: string
  className?: string
  disabled?: boolean
}) => {
  const [isDeleting, setIsDeleting] = useState(false)

  const { handleDeleteItem } = useCart()

  const handleDelete = async (id: string) => {
    setIsDeleting(true)
    await handleDeleteItem(id)
  }

  return (
    <div
      className={cn(
        "flex items-center justify-between text-small-regular",
        className,
      )}
    >
      <button
        className={cn(
          "text-foreground text-xs border border-input rounded px-2 py-1 hover:bg-muted min-w-20 flex items-center justify-center",
          disabled ? "opacity-50 pointer-events-none" : "opacity-100",
        )}
        onClick={() => handleDelete(id)}
        disabled={disabled}
      >
        {isDeleting ? <Spinner size={12} /> : "Remove"}
      </button>
    </div>
  )
}

export default DeleteButton

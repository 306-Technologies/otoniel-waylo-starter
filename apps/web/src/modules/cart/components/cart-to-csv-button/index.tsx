import { Text } from "@waylo-commerce/ui/components/text"
import { cartToCsv } from "@/lib/util/convert-cart-to-csv"
import { B2BCart } from "@/types"
import { useState, type ReactNode } from "react"

type CartToCsvButtonProps = {
  cart: B2BCart
  className?: string
  children: ReactNode
}

const CartToCsvButton = ({
  cart,
  className,
  children,
}: CartToCsvButtonProps) => {
  const [isExportingCart, setIsExportingCart] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleExportCart = async () => {
    setIsExportingCart(true)
    setError(null)

    const csv = cartToCsv(cart)
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })

    try {
      if (window.showSaveFilePicker) {
        const fileHandle = await window.showSaveFilePicker({
          suggestedName: "cart.csv",
          startIn: "downloads",
          types: [
            { description: "CSV File", accept: { "text/csv": [".csv"] } },
          ],
        })
        const writable = await fileHandle.createWritable()
        await writable.write(blob)
        await writable.close()
      } else {
        // Fallback for browsers that don't support the File System Access API
        const url = URL.createObjectURL(blob)
        const link = document.createElement("a")
        link.href = url
        link.download = "cart.csv"
        link.click()
        URL.revokeObjectURL(url)
      }
    } catch (error: any) {
      setError(error.message)
    }

    setIsExportingCart(false)
  }

  return (
    <div className="flex flex-col gap-y-2 items-center">
      <button
        type="button"
        className={className}
        onClick={handleExportCart}
        disabled={isExportingCart}
      >
        {children}
      </button>
      {error && <Text className="text-destructive">{error}</Text>}
    </div>
  )
}

export default CartToCsvButton

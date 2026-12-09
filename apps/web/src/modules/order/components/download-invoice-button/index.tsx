import { toast } from "@waylo-commerce/ui/components/toaster"
import { FileDownIcon } from "lucide-react"
import { useState } from "react"

import { downloadOrderInvoice } from "@/lib/data/orders"
import Button from "@/modules/common/components/button"

const saveFile = (filename: string, contentBase64: string) => {
  const bytes = Uint8Array.from(atob(contentBase64), (char) =>
    char.charCodeAt(0)
  )
  const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }))
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const DownloadInvoiceButton = ({ orderId }: { orderId: string }) => {
  const [isDownloading, setIsDownloading] = useState(false)

  const handleDownload = async () => {
    setIsDownloading(true)
    try {
      const pdf = await downloadOrderInvoice(orderId)
      saveFile(pdf.filename, pdf.content_base64)
    } catch {
      toast.error("Couldn't download the invoice. Try again later.")
    } finally {
      setIsDownloading(false)
    }
  }

  return (
    <Button
      variant="secondary"
      onClick={handleDownload}
      isLoading={isDownloading}
      data-testid="download-invoice-button"
    >
      <FileDownIcon size={16} /> Download invoice
    </Button>
  )
}

export default DownloadInvoiceButton

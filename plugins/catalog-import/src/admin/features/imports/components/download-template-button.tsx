import { ArrowDownTray } from "@medusajs/icons"
import { Button, toast } from "@medusajs/ui"
import { useState } from "react"
import { importsApi } from "../api"

export const DownloadTemplateButton = () => {
  const [busy, setBusy] = useState(false)

  const download = async () => {
    setBusy(true)
    try {
      const response = await importsApi.template()
      const url = URL.createObjectURL(await response.blob())
      const link = document.createElement("a")
      link.href = url
      link.download = "waylo-commerce-products.csv"
      link.click()
      URL.revokeObjectURL(url)
    } catch {
      toast.error("Couldn't download the template")
    } finally {
      setBusy(false)
    }
  }

  return (
    <Button type="button" size="small" variant="secondary" onClick={download} isLoading={busy}>
      <ArrowDownTray />
      Download template
    </Button>
  )
}

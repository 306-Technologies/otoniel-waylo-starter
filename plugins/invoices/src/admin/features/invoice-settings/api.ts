import { sdk } from "../../lib/sdk"
import type { InvoiceSettings, InvoiceSettingsUpdate } from "./types"

export const invoiceSettingsApi = {
  retrieve: () => sdk.client.fetch<{ invoice_settings: InvoiceSettings }>("/admin/invoice-settings"),
  update: (body: InvoiceSettingsUpdate) =>
    sdk.client.fetch<{ invoice_settings: InvoiceSettings }>("/admin/invoice-settings", {
      method: "POST",
      body,
    }),
  uploadLogo: async (file: File): Promise<{ id: string; url: string }> => {
    const { files } = await sdk.admin.upload.create({ files: [file] })
    const [uploaded] = files
    if (!uploaded) {
      throw new Error("The upload returned no file")
    }
    return { id: uploaded.id, url: uploaded.url }
  },
}

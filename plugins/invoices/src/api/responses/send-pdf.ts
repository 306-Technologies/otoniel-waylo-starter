import type { MedusaResponse } from "@medusajs/framework/http"

export function sendPdf(res: MedusaResponse, pdf: { filename: string; content: Buffer }): void {
  const filename = pdf.filename.replace(/[^A-Za-z0-9._/-]/g, "_").replace(/\//g, "-")
  res.set({
    "Content-Type": "application/pdf",
    "Content-Disposition": `attachment; filename="${filename}"`,
    "Content-Length": String(pdf.content.length),
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  })
  res.status(200).send(pdf.content)
}

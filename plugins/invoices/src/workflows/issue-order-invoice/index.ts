import { acquireLockStep, emitEventStep, releaseLockStep } from "@medusajs/medusa/core-flows"
import { createWorkflow, transform, when, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { INVOICE_ISSUED_EVENT, INVOICE_NUMBERING_LOCK, orderInvoiceLock } from "../../invoices/constants"
import { createInvoiceStep } from "./steps/create-invoice"
import { deleteReplacedInvoiceFileStep } from "./steps/delete-replaced-invoice-file"
import { type IssueOrderInvoiceMode, prepareOrderInvoiceStep } from "./steps/prepare-order-invoice"
import { renderOrderInvoiceStep } from "./steps/render-order-invoice"
import { replaceInvoiceFileStep } from "./steps/replace-invoice-file"
import { uploadInvoiceFileStep } from "./steps/upload-invoice-file"

export type IssueOrderInvoiceInput = {
  order_id: string
  mode: IssueOrderInvoiceMode
}

export type IssueOrderInvoiceResult = {
  order_id: string
  action: "skip" | "create" | "replace"
}

// Issues an order's invoice, or regenerates its PDF. One store-wide lock covers reading the
// highest number through inserting the invoice, and nothing that can fail runs after the
// insert, so a number is only taken by an invoice that exists: numbers stay gap-free.
// A refresh never takes a number, so it only locks its own order.
export const issueOrderInvoiceWorkflow = createWorkflow(
  "issue-order-invoice",
  function (input: IssueOrderInvoiceInput) {
    const lockKeys = transform({ input }, ({ input }) =>
      input.mode === "refresh" ? [orderInvoiceLock(input.order_id)] : [INVOICE_NUMBERING_LOCK, orderInvoiceLock(input.order_id)]
    )
    acquireLockStep({ key: lockKeys, timeout: 30, ttl: 120 })

    const prepared = prepareOrderInvoiceStep(input)

    const file = when("render-invoice", { prepared }, ({ prepared }) => prepared.action !== "skip").then(() => {
      const rendered = renderOrderInvoiceStep({
        document: prepared.document,
        logo_file_id: prepared.logo_file_id,
      })
      return uploadInvoiceFileStep(rendered)
    })

    when("create-invoice", { prepared }, ({ prepared }) => prepared.action === "create").then(() => {
      const createInput = transform({ prepared, file }, ({ prepared, file }) => ({
        order_id: prepared.order_id,
        display_number: prepared.display_number,
        number: prepared.number,
        file_id: file?.file_id ?? "",
        issued_at: prepared.issued_at,
      }))
      const invoice = createInvoiceStep(createInput)
      const event = transform({ invoice }, ({ invoice }) => ({
        eventName: INVOICE_ISSUED_EVENT,
        data: { id: invoice.id, order_id: invoice.order_id },
      }))
      emitEventStep(event)
    })

    when("replace-invoice", { prepared }, ({ prepared }) => prepared.action === "replace").then(() => {
      const replaceInput = transform({ prepared, file }, ({ prepared, file }) => ({
        existing: prepared.existing,
        file_id: file?.file_id ?? "",
      }))
      replaceInvoiceFileStep(replaceInput)
      deleteReplacedInvoiceFileStep(prepared.existing)
    })

    releaseLockStep({ key: lockKeys })

    const result = transform({ prepared }, ({ prepared }): IssueOrderInvoiceResult => ({
      order_id: prepared.order_id,
      action: prepared.action,
    }))

    return new WorkflowResponse(result)
  }
)

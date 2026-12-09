# plugins/invoices: order invoice PDFs

Owns the `invoice` module (`invoice`, `invoice_settings`). Contract: the `Invoices` tags in `docs/specs/openapi/admin.yaml` and `store.yaml`, and `invoice.issued` in `docs/specs/events/`. Design: `docs/architecture.md`, "invoices".

## Numbering
- Invoice numbers are legal records: sequential, gap-free, never reused. `issueOrderInvoiceWorkflow` holds the lock `invoices:numbering` from reading the highest number to inserting the invoice, and the insert is the last step that can fail. Keep it that way: a step that can fail after `create-invoice` would compensate the insert after a later invoice took the next number, leaving a gap.
- The lock holds across processes only with Redis locking, which the preset registers when `REDIS_URL` is set. The unique index on `display_number` is the backstop: a duplicate fails and the event is retried.
- `invoice_settings.next_number` is a floor, not a counter: the next number is `max(next_number, highest + 1)` (`invoices/numbering.ts`). It can only be set above the highest issued.
- Regenerating keeps `number`, `display_number` and `issued_at`. A new prefix only shows on invoices issued afterwards.

## Generation
- `order.placed` issues the invoice (`mode: "issue"`, skips an order that has one). Order changes mark it `stale`, then regenerate (`mode: "refresh"`, skips an order without one), best-effort. The admin's Generate/Regenerate is `mode: "generate"`. Draft orders get none.
- The company link is written by the company plugin's own `order.placed` subscriber, so it may not exist yet; the buyer's company then comes from their membership.
- Totals come from the order (`item_subtotal`, `discount_subtotal`, `shipping_subtotal`, `total`). Each tax row is the sum of tax lines with the same code, rate and description over items and shipping, at `rate × (subtotal − discount)` like Medusa's own calculation, so rows can differ from `tax_total` by rounding.
- Server code can't import `@waylo-commerce/utils` (ESM), so `address-lines.ts` copies `formatAddressLines`. Admin code uses the package.

## PDF and files
- pdfmake with the built-in Helvetica fonts, so only WinAnsi characters print *(verify: merchants with non-Latin names or addresses need an embedded font)*. `render-invoice-pdf.ts` denies every local path and URL except the font names; the logo is passed as a data URL read through the file module.
- pdfmake stays on 0.3.14: 0.3.15 pulls pdfkit 0.21, whose fontkit is ESM-only and can't load under Jest (`apps/api` HTTP tests boot this plugin). The render unit test fails if that comes back.
- PDFs are uploaded `private`. Never return a file URL: the local file provider serves private files from `static/` too, named `private-<ms>-<filename>`, so the stored filename carries a random UUID (`render-order-invoice.ts`). Routes read the file with `getAsBuffer` after their access check and name the download after the invoice number.
- A logo must be a PNG or JPEG (checked on save and on render), so `logo_file_id` can't point the settings' `logo_url` at another private file.
- Logos are uploaded with the native `POST /admin/uploads`, which is in the `products` area *(verify: staff with invoice settings but no product edit can't change the logo)*.

## Access
- Order invoice routes sit under `/admin/orders*`, so the `orders` area covers them. Settings are `settings_invoices`.
- Store routes: the customer who placed the order, or an active employee with `view_company_orders` in the order's company (`invoices/invoice-visibility.ts`). Everything else is 404. The check runs in the handler, not middleware, and the spec says `x-waylo-permission: none`, because the order's owner needs no membership; only the colleague path checks the permission.

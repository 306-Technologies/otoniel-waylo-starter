import { ArrowUpRightOnBox } from "@medusajs/icons"
import { Alert, Badge, Button, Drawer, Heading, Skeleton, Text } from "@medusajs/ui"
import type { ReactNode } from "react"
import { Link } from "react-router-dom"
import { useImportProduct } from "../queries"
import type { Import, ImportProduct } from "../types"
import { ProductActionBadge, ProductOutcomeBadge } from "./status-badges"

const money = (amount: number, currency: string) =>
  new Intl.NumberFormat(undefined, { style: "currency", currency: currency.toUpperCase() }).format(amount)

const rowsLabel = (rows: number[]) =>
  rows.length > 1 ? `Rows ${rows[0]}–${rows[rows.length - 1]}` : `Row ${rows[0] ?? ""}`

// Descriptions arrive as the platform's HTML; the drawer shows them as plain text.
const plainText = (html: string) =>
  new DOMParser().parseFromString(html, "text/html").body.textContent?.replace(/\s+/g, " ").trim() ?? ""

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="flex flex-col gap-y-3 px-6 py-4">
    <Text size="small" weight="plus">
      {title}
    </Text>
    {children}
  </div>
)

const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="grid grid-cols-[120px_1fr] items-start gap-x-4">
    <Text size="small" className="text-ui-fg-subtle">
      {label}
    </Text>
    <div className="txt-small text-ui-fg-base min-w-0 break-words">{children}</div>
  </div>
)

export const ImportProductDrawer = ({
  importRecord,
  product,
  started,
  onClose,
}: {
  importRecord: Import
  product: ImportProduct | null
  started: boolean
  onClose: () => void
}) => {
  const { data, isLoading } = useImportProduct(
    importRecord.id,
    product?.id ?? null,
    importRecord.status === "running",
  )
  // The row from the table renders straight away; the file's data fills in when it arrives.
  const detail = data?.import_product
  const current = detail ?? product
  const parsed = detail?.data ?? null
  const currency = importRecord.currency_code

  return (
    <Drawer open={product !== null} onOpenChange={(open) => !open && onClose()}>
      <Drawer.Content>
        <Drawer.Header>
          <div className="flex min-w-0 flex-col gap-y-1">
            <Drawer.Title asChild>
              <Heading className="truncate">{current?.title ?? "Untitled"}</Heading>
            </Drawer.Title>
            <Drawer.Description asChild>
              <Text size="small" className="text-ui-fg-subtle">
                {current ? rowsLabel(current.rows) : ""}
                {current?.handle ? ` · ${current.handle}` : ""}
              </Text>
            </Drawer.Description>
            {current && (
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <ProductActionBadge action={current.action} />
                {started && <ProductOutcomeBadge outcome={current.outcome} />}
                {parsed && (
                  <Badge size="2xsmall" color="grey">
                    {parsed.status === "draft" ? "Draft" : "Published"}
                  </Badge>
                )}
              </div>
            )}
          </div>
        </Drawer.Header>

        {current && (
          <Drawer.Body className="divide-y overflow-y-auto p-0">
            {(current.reason || current.warnings.length > 0) && (
              <div className="flex flex-col gap-y-3 px-6 py-4">
                {current.reason && (
                  <Alert variant={current.action === "skip" ? "info" : "error"}>{current.reason}</Alert>
                )}
                {current.warnings.length > 0 && (
                  <Alert variant="warning">
                    <ul className="flex flex-col gap-y-1">
                      {current.warnings.map((warning) => (
                        <li key={warning}>{warning}</li>
                      ))}
                    </ul>
                  </Alert>
                )}
              </div>
            )}

            <Section title="Details">
              <Field label="Price">
                {current.min_price === null || current.max_price === null
                  ? "–"
                  : current.min_price === current.max_price
                    ? money(current.min_price, currency)
                    : `${money(current.min_price, currency)} – ${money(current.max_price, currency)}`}
              </Field>
              <Field label="Variants">{current.variant_count}</Field>
              <Field label="Categories">
                {current.categories.length ? current.categories.map((path) => path.join(" › ")).join(", ") : "–"}
              </Field>
              {parsed && <Field label="Tags">{parsed.tags.length ? parsed.tags.join(", ") : "–"}</Field>}
            </Section>

            {isLoading && (
              <div className="flex flex-col gap-y-2 px-6 py-4">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-16 w-full" />
              </div>
            )}

            {parsed && parsed.images.length > 0 && (
              <Section title={`Images (${parsed.images.length})`}>
                <div className="grid grid-cols-4 gap-2">
                  {parsed.images.map((src) => (
                    <a
                      key={src}
                      href={src}
                      target="_blank"
                      rel="noreferrer"
                      className="bg-ui-bg-subtle shadow-borders-base aspect-square overflow-hidden rounded-md"
                    >
                      <img src={src} alt="" loading="lazy" className="size-full object-cover" />
                    </a>
                  ))}
                </div>
              </Section>
            )}

            {parsed?.description && (
              <Section title="Description">
                <Text size="small" className="text-ui-fg-subtle line-clamp-6">
                  {plainText(parsed.description)}
                </Text>
              </Section>
            )}

            {parsed && parsed.variants.length > 0 && (
              <Section title={`Variants (${parsed.variants.length})`}>
                <div className="shadow-borders-base overflow-hidden rounded-md">
                  <table className="w-full">
                    <thead className="bg-ui-bg-subtle">
                      <tr className="txt-compact-small-plus text-ui-fg-subtle text-left">
                        <th className="px-3 py-2 font-normal">Variant</th>
                        <th className="px-3 py-2 font-normal">SKU</th>
                        <th className="px-3 py-2 text-right font-normal">Price</th>
                        <th className="px-3 py-2 text-right font-normal">Stock</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {parsed.variants.map((variant, index) => (
                        <tr key={variant.sku ?? index} className="txt-compact-small text-ui-fg-base align-top">
                          <td className="px-3 py-2">
                            {Object.values(variant.options).join(" / ") || variant.title}
                          </td>
                          <td className="text-ui-fg-subtle px-3 py-2">{variant.sku ?? "–"}</td>
                          <td className="px-3 py-2 text-right tabular-nums">
                            <div>{money(variant.price, currency)}</div>
                            {variant.sale_price !== null && (
                              <div className="text-ui-fg-muted">On sale {money(variant.sale_price, currency)}</div>
                            )}
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums">
                            {variant.manage_inventory ? (variant.stock ?? 0).toLocaleString() : "Not tracked"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Section>
            )}
          </Drawer.Body>
        )}

        {current?.product_id && (
          <Drawer.Footer>
            <Button size="small" variant="secondary" asChild>
              <Link to={`/products/${current.product_id}`}>
                <ArrowUpRightOnBox />
                {current.outcome === "pending" ? "Open matched product" : "Open product"}
              </Link>
            </Button>
          </Drawer.Footer>
        )}
      </Drawer.Content>
    </Drawer>
  )
}

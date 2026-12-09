import { Button } from "@waylo-commerce/ui/components/button"
import { Textarea } from "@waylo-commerce/ui/components/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@waylo-commerce/ui/components/table"
import { toast } from "@waylo-commerce/ui/components/toaster"
import { UploadIcon } from "lucide-react"
import { useRef, useState } from "react"

import { addToCartBulk } from "@/lib/data/cart"
import { lookupQuickOrderCsv, lookupQuickOrderSkus } from "@/lib/data/quick-order"
import { convertToLocale } from "@/lib/util/money"
import { MAX_CSV_BYTES, MAX_QUICK_ORDER_ROWS, parseSkuLines } from "@/lib/util/quick-order"
import type { QuickOrderLookup, QuickOrderRowError } from "@/types/quick-order"
import { useNavigate, useParams } from "@tanstack/react-router"

const REASONS: Record<QuickOrderRowError["reason"], string> = {
  missing_sku: "No SKU",
  invalid_quantity: "Quantity must be a whole number of at least 1",
  not_found: "No product with this SKU",
  invalid_row: "Can't read this line",
}

const QuickOrderForm = () => {
  const { countryCode = "" } = useParams({ strict: false })
  const navigate = useNavigate()
  const fileInput = useRef<HTMLInputElement>(null)
  const [text, setText] = useState("")
  const [lookup, setLookup] = useState<QuickOrderLookup | null>(null)
  const [source, setSource] = useState<"typed" | "csv">("typed")
  const [isChecking, setIsChecking] = useState(false)
  const [isAdding, setIsAdding] = useState(false)

  const check = async (run: () => Promise<QuickOrderLookup>) => {
    setIsChecking(true)
    try {
      setLookup(await run())
    } catch {
      toast.error("Couldn't check these items. Try again.")
    } finally {
      setIsChecking(false)
    }
  }

  const checkTyped = () => {
    const items = parseSkuLines(text)
    if (!items.length) {
      return
    }
    if (items.length > MAX_QUICK_ORDER_ROWS) {
      toast.error(`Enter at most ${MAX_QUICK_ORDER_ROWS} lines at a time.`)
      return
    }
    setSource("typed")
    void check(() => lookupQuickOrderSkus({ items, countryCode }))
  }

  const checkFile = async (file: File) => {
    if (file.size > MAX_CSV_BYTES) {
      toast.error("The file is over 1 MB. Split it and upload each part.")
      return
    }
    const csv = await file.text()
    setSource("csv")
    await check(() => lookupQuickOrderCsv({ csv, countryCode }))
  }

  const addAll = async () => {
    if (!lookup?.lines.length) {
      return
    }
    setIsAdding(true)
    try {
      await addToCartBulk({
        lineItems: lookup.lines.map(({ variant_id, quantity }) => ({ variant_id, quantity })),
        countryCode,
      })
      toast.success(`Added ${lookup.lines.length} item${lookup.lines.length === 1 ? "" : "s"} to your cart.`)
      setLookup(null)
      setText("")
      await navigate({ href: `/${countryCode}/cart` })
    } catch {
      toast.error("Couldn't add these items. Check the quantities and try again.")
    } finally {
      setIsAdding(false)
    }
  }

  return (
    <div className="flex flex-col gap-6" data-testid="quick-order">
      <div className="flex flex-col gap-2">
        <label htmlFor="quick-order-skus" className="text-sm font-medium">
          SKUs and quantities
        </label>
        <Textarea
          id="quick-order-skus"
          rows={8}
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={"TOWEL-12, 24\nMOP-1, 3"}
          className="font-mono"
          data-testid="quick-order-input"
        />
        <p className="text-xs text-muted-foreground">
          One SKU per line, then the quantity. Or upload a CSV with a SKU and a quantity on each line (up to{" "}
          {MAX_QUICK_ORDER_ROWS} lines, 1 MB).
        </p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={checkTyped} isLoading={isChecking && source === "typed"} disabled={!text.trim()}>
            Check items
          </Button>
          <Button
            variant="secondary"
            onClick={() => fileInput.current?.click()}
            isLoading={isChecking && source === "csv"}
          >
            <UploadIcon size={16} /> Upload CSV
          </Button>
          <input
            ref={fileInput}
            type="file"
            accept=".csv,text/csv,text/plain"
            className="hidden"
            data-testid="quick-order-file"
            onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ""
              if (file) {
                void checkFile(file)
              }
            }}
          />
        </div>
      </div>

      {lookup && (
        <div className="flex flex-col gap-4" data-testid="quick-order-review">
          {lookup.errors.length > 0 && (
            <div className="rounded-xl border border-border p-4" role="alert">
              <p className="text-sm font-medium text-destructive">
                {lookup.errors.length} {lookup.errors.length === 1 ? "line" : "lines"} can’t be added
              </p>
              <ul className="mt-2 flex flex-col gap-1 text-sm text-muted-foreground">
                {lookup.errors.map((error) => (
                  <li key={`${error.row}-${error.reason}`}>
                    {source === "csv" ? "Line" : "Row"} {error.row}
                    {error.sku ? <span className="font-mono"> {error.sku}</span> : null}: {REASONS[error.reason]}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {lookup.lines.length > 0 && (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>SKU</TableHead>
                    <TableHead>Product</TableHead>
                    <TableHead className="text-right">Quantity</TableHead>
                    <TableHead className="text-right">Unit price</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {lookup.lines.map((line) => {
                    const short = line.available_quantity !== null && line.available_quantity < line.quantity
                    return (
                      <TableRow key={line.variant_id}>
                        <TableCell className="font-mono">{line.sku}</TableCell>
                        <TableCell>
                          <span className="flex flex-col">
                            <span>{line.product_title}</span>
                            {line.variant_title && (
                              <span className="text-xs text-muted-foreground">{line.variant_title}</span>
                            )}
                            {short && (
                              <span className="text-xs text-warning">Only {line.available_quantity} in stock</span>
                            )}
                          </span>
                        </TableCell>
                        <TableCell className="text-right">{line.quantity}</TableCell>
                        <TableCell className="text-right">
                          {line.unit_price === null
                            ? "-"
                            : convertToLocale({ amount: line.unit_price, currency_code: line.currency_code })}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
              <div className="flex justify-end">
                <Button onClick={addAll} isLoading={isAdding} data-testid="quick-order-add">
                  Add {lookup.lines.length} item{lookup.lines.length === 1 ? "" : "s"} to cart
                </Button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}

export default QuickOrderForm

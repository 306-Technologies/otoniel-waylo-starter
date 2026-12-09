import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@waylo-commerce/ui/components/accordion"
import { Switch } from "@waylo-commerce/ui/components/switch"
import { cn } from "@waylo-commerce/ui/lib/utils"
import ToolbarSelect from "@/modules/common/components/toolbar-select"
import { SearchIcon } from "@/modules/layout/components/icons"
import type { HttpTypes } from "@medusajs/types"
import { ChevronRightIcon } from "lucide-react"
import { useId, useMemo, useState } from "react"

import CompactGallery from "./compact-gallery"
import OrderFooter from "./order-footer"
import PriceLine from "./price-line"
import { EASE, imagesOf, lowestPrice, moneyFor, realOptions } from "./shared"
import { type OrderLines, useOrderLines } from "./use-order-lines"
import VariantRows from "./variant-rows"
import VolumePricing from "./volume-pricing"
import {
  isAvailable,
  matches,
  unitAmountOf,
  valueOf,
  valuesOf,
  type Variant,
} from "./variants"

const ALL = "__all"

const plural = (count: number, word: string) =>
  `${count} ${word}${count === 1 ? "" : "s"}`

/**
 * Figma "Block 14 · Product buy box", Display = Grouped list, for products with many variants:
 * a compact header, then search, a dropdown per option and "In stock only" above collapsible
 * groups. Rows are the last option's values, grouped by the option before it; a product with one
 * option is a single list.
 */
export default function GroupedLayout({
  product,
  variants,
  region,
}: {
  product: HttpTypes.StoreProduct
  variants: Variant[]
  region: HttpTypes.StoreRegion
}) {
  const lines = useOrderLines({ product, variants, region })
  const money = moneyFor(variants, region)
  const options = realOptions(product)
  const groupOption = options.length > 1 ? options[options.length - 2] : null

  const [query, setQuery] = useState("")
  const [inStockOnly, setInStockOnly] = useState(false)
  const [picked, setPicked] = useState<Record<string, string>>({})
  const [open, setOpen] = useState<string[] | null>(null)
  const stockId = useId()

  // After any filter change every matching group opens, so results never sit collapsed;
  // opening or closing one by hand takes over from there.
  const filtered = () => setOpen(null)

  const term = query.trim().toLowerCase()
  const rows = useMemo(
    () =>
      variants.filter(
        (variant) =>
          (!inStockOnly || isAvailable(variant)) &&
          matches(variant, term) &&
          Object.entries(picked).every(
            ([optionId, value]) => valueOf(variant, optionId) === value
          )
      ),
    [variants, inStockOnly, term, picked]
  )

  // A row names every option except its group's and any a dropdown has pinned to one value.
  const labelOptions = options.filter(
    (option) => option.id !== groupOption?.id && !picked[option.id]
  )
  const rowLabel = (variant: Variant) =>
    labelOptions
      .map((option) => valueOf(variant, option.id))
      .filter(Boolean)
      .join(" / ") ||
    variant.title ||
    variant.sku ||
    ""
  const labelTitle =
    labelOptions.length === 1 ? labelOptions[0].title : "Variant"

  const groups = groupOption
    ? valuesOf(variants, groupOption.id)
        .map((value) => ({
          value,
          all: variants.filter(
            (variant) => valueOf(variant, groupOption.id) === value
          ),
          rows: rows.filter(
            (variant) => valueOf(variant, groupOption.id) === value
          ),
        }))
        .filter((group) => group.rows.length > 0)
    : []

  // Unfiltered, the first group opens; filtered, every group that matches.
  const filtering =
    Boolean(term) || inStockOnly || Object.keys(picked).length > 0
  const defaultOpen = filtering
    ? groups.map((group) => group.value)
    : groups.slice(0, 1).map((group) => group.value)

  const images = imagesOf(product)
  const eyebrow = product.categories?.[0]?.name

  return (
    <div className="flex flex-col gap-6 rounded-3xl bg-card p-5 text-card-foreground xsmall:p-8">
      <div className="flex flex-col gap-6 xsmall:flex-row xsmall:gap-8">
        <CompactGallery
          images={images}
          alt={product.title}
          className="w-full xsmall:w-56 small:w-80 large:w-96"
        />
        <div className="flex min-w-0 flex-col gap-3.5">
          {eyebrow && (
            <p className="font-mono text-2xs font-medium uppercase tracking-widest text-muted-foreground">
              {eyebrow}
            </p>
          )}
          <h1 className="heading-section" data-testid="product-title">
            {product.title}
          </h1>
          <PriceLine variants={variants} money={money} />
          {product.description && (
            <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
              {product.description}
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <label className="flex h-10 w-full items-center gap-2 rounded-xl bg-muted px-3 text-sm focus-within:shadow-focus small:w-72">
          <SearchIcon className="shrink-0 text-muted-foreground" />
          <span className="sr-only">Search variants</span>
          <input
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              filtered()
            }}
            placeholder={`Search ${options
              .map((option) => option.title.toLowerCase())
              .join(", ")} or SKU`}
            className="w-full min-w-0 bg-transparent outline-none placeholder:text-muted-foreground"
          />
        </label>
        {options.map((option) => {
          const values = valuesOf(variants, option.id)
          return (
            <ToolbarSelect
              key={option.id}
              label={option.title}
              separator=""
              value={picked[option.id] ?? ALL}
              active={Boolean(picked[option.id])}
              options={[
                { value: ALL, label: `All ${values.length}` },
                ...values.map((value) => ({ value, label: value })),
              ]}
              onChange={(value) => {
                setPicked((prev) => {
                  const { [option.id]: _removed, ...rest } = prev
                  return value === ALL ? rest : { ...rest, [option.id]: value }
                })
                filtered()
              }}
            />
          )
        })}
        <div className="flex items-center gap-2 pl-2 pr-1">
          <Switch
            id={stockId}
            checked={inStockOnly}
            onCheckedChange={(checked) => {
              setInStockOnly(checked)
              filtered()
            }}
          />
          <label
            htmlFor={stockId}
            className="cursor-pointer text-sm font-medium"
          >
            In stock only
          </label>
        </div>
        <p className="ml-auto font-mono text-xs text-muted-foreground">
          {rows.length} of {plural(variants.length, "variant")}
        </p>
      </div>

      {groupOption ? (
        groups.length ? (
          <Accordion
            type="multiple"
            value={open ?? defaultOpen}
            onValueChange={setOpen}
            className="flex flex-col gap-2"
          >
            {groups.map((group) => (
              <Group
                key={group.value}
                group={group}
                labelTitle={labelTitle}
                rowLabel={rowLabel}
                lines={lines}
                money={money}
              />
            ))}
          </Accordion>
        ) : (
          <NoMatch />
        )
      ) : (
        <div className="quick-order-table overflow-hidden rounded-xl border border-border">
          <VariantRows
            rows={rows}
            labelTitle={labelTitle}
            rowLabel={rowLabel}
            lines={lines}
            money={money}
          />
        </div>
      )}

      <VolumePricing variants={variants} lines={lines} money={money} />

      <OrderFooter lines={lines} money={money} showClear className="pt-5" />
    </div>
  )
}

const NoMatch = () => (
  <p className="rounded-xl border border-border px-4 py-6 text-sm text-muted-foreground">
    No variants match these filters.
  </p>
)

function Group({
  group,
  labelTitle,
  rowLabel,
  lines,
  money,
}: {
  group: { value: string; all: Variant[]; rows: Variant[] }
  labelTitle: string
  rowLabel: (variant: Variant) => string
  lines: OrderLines
  money: (amount: number) => string
}) {
  const price = lowestPrice(group.all)
  const picked = group.all.filter((variant) => lines.quantityOf(variant) > 0)
  const units = picked.reduce(
    (sum, variant) => sum + lines.quantityOf(variant),
    0
  )
  const total = picked.reduce(
    (sum, variant) =>
      sum +
      lines.quantityOf(variant) *
        (unitAmountOf(variant, lines.quantityOf(variant)) ?? 0),
    0
  )

  return (
    <AccordionItem
      value={group.value}
      className="overflow-hidden rounded-xl border border-border"
    >
      <AccordionTrigger
        indicator={false}
        className="gap-3 rounded-none py-3.5 pl-4 pr-4 transition-colors duration-150 hover:bg-muted/60 group-data-[state=open]:bg-muted"
      >
        <ChevronRightIcon
          aria-hidden
          size={16}
          className={cn(
            "shrink-0 text-muted-foreground transition-transform duration-300 group-data-[state=open]:rotate-90",
            EASE
          )}
        />
        <span className="text-base font-semibold">{group.value}</span>
        <span className="hidden font-mono text-xs text-muted-foreground xsmall:inline">
          {plural(group.all.length, "variant")}
          {price && ` · from ${money(price.lowest)}`}
        </span>
        <span className="ml-auto text-sm font-normal">
          {units ? (
            <>
              {plural(picked.length, "variant")} · {plural(units, "unit")}
            </>
          ) : (
            <span className="text-muted-foreground">No units</span>
          )}
        </span>
        <span
          className={cn(
            "w-24 shrink-0 text-right font-mono text-sm",
            units ? "font-semibold" : "text-muted-foreground/60"
          )}
        >
          {units ? money(total) : "—"}
        </span>
      </AccordionTrigger>
      <AccordionContent className="quick-order-table px-4 pb-2">
        <VariantRows
          rows={group.rows}
          labelTitle={labelTitle}
          rowLabel={rowLabel}
          lines={lines}
          money={money}
        />
      </AccordionContent>
    </AccordionItem>
  )
}

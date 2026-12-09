import { cn } from "@waylo-commerce/ui/lib/utils"
import { useSpending } from "@/lib/hooks/use-spending"
import { convertToLocale } from "@/lib/util/money"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import {
  ArrowRightIcon,
  CheckIcon,
  ChevronLeftIcon,
  PlusMinusIcon,
} from "@/modules/layout/components/icons"
import Kbd, { useModifierKey } from "@/modules/layout/components/kbd"
import StoreMark from "@/modules/layout/components/store-mark"
import type { B2BCart, B2BCustomer, StoreCompanyCredit } from "@/types"
import type { EmployeeSpending, SpendingPeriod } from "@/types"
import type { HttpTypes } from "@medusajs/types"
import { useLocation } from "@tanstack/react-router"
import { useId, useState } from "react"

type Category = HttpTypes.StoreProductCategory

// One ease for every hover and open/close in the sidebar: quick start, soft landing.
export const EASE = "ease-emphasized motion-reduce:transition-none"
const HOVER = `transition-colors duration-150 ${EASE}`

/** ⌘B / Ctrl+B opens and closes the sidebar (the layout listens for it). */
export const SIDEBAR_SHORTCUT = "Meta+B Control+B"

const ROW = `flex w-full items-center justify-between py-3.5 pl-5 pr-[18px] ${HOVER}`

/** The storefront's left panel: store mark, category navigation and the account card. */
export default function Sidebar({
  categories,
  customer,
  cart,
  currencyCode,
  credit,
  onClose,
  closeLabel,
  className,
}: {
  categories: Category[]
  customer: B2BCustomer | null
  cart: B2BCart | null
  /** The cart's currency, else the region's, so the budget shows before anything is added. */
  currencyCode: string | null
  credit: StoreCompanyCredit | null
  onClose: () => void
  closeLabel: string
  className?: string
}) {
  const modifier = useModifierKey()

  return (
    <aside
      className={cn(
        "flex flex-col overflow-hidden rounded-[calc(var(--radius)*4.5)] bg-card text-card-foreground shadow-[0px_10px_30px_-10px_rgba(26,20,13,0.06),0px_1px_2px_0px_rgba(26,20,13,0.05)]",
        className
      )}
    >
      <div className="flex shrink-0 items-center justify-between border-b border-border/60 py-[18px] pl-5 pr-4">
        <LocalizedClientLink href="/" className="flex items-center gap-x-2.5">
          <StoreMark heading />
        </LocalizedClientLink>
        <button
          type="button"
          onClick={onClose}
          aria-label={closeLabel}
          title={`${closeLabel} (${modifier} B)`}
          aria-keyshortcuts={SIDEBAR_SHORTCUT}
          className={cn(
            "flex items-center gap-1.5 rounded-[calc(var(--radius)*1.5)] p-0.5 hover:bg-muted",
            HOVER
          )}
        >
          <Kbd keys={[modifier, "B"]} className="hidden small:inline-flex" />
          <ChevronLeftIcon />
        </button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <CategoryNav categories={categories} />

        <LocalizedClientLink
          href="/store"
          className={cn(
            ROW,
            "group border-b border-border/60 font-medium hover:bg-muted"
          )}
        >
          Shop all
          <ArrowRightIcon
            className={cn(
              "text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5",
              EASE
            )}
          />
        </LocalizedClientLink>

        <div className="mt-auto shrink-0 px-4 pb-5 pt-4">
          <AccountCard
            customer={customer}
            cart={cart}
            currencyCode={currencyCode}
            credit={credit}
          />
        </div>
      </div>
    </aside>
  )
}

function CategoryNav({ categories }: { categories: Category[] }) {
  const pathname = useLocation({ select: (location) => location.pathname })
  const topLevel = categories.filter((c) => !c.parent_category_id)
  const childrenOf = (id: string) =>
    categories.filter((c) => c.parent_category_id === id)

  // Open the section holding the current category, otherwise the first one.
  const current = topLevel.find((c) =>
    [c, ...childrenOf(c.id)].some((x) =>
      pathname.endsWith(`/categories/${x.handle}`)
    )
  )
  const [open, setOpen] = useState<string | null>(
    current?.id ?? topLevel[0]?.id ?? null
  )

  return (
    <nav aria-label="Categories">
      <ul>
        {topLevel.map((category) => (
          <CategorySection
            key={category.id}
            category={category}
            items={childrenOf(category.id)}
            open={open === category.id}
            onToggle={() =>
              setOpen((id) => (id === category.id ? null : category.id))
            }
          />
        ))}
      </ul>
    </nav>
  )
}

function CategorySection({
  category,
  items,
  open,
  onToggle,
}: {
  category: Category
  items: Category[]
  open: boolean
  onToggle: () => void
}) {
  const panelId = useId()
  // "All <category>" counts its own products and its subcategories' together.
  const total = [category, ...items].reduce(
    (sum, item) => sum + (item.products?.length ?? 0),
    0
  )

  if (items.length === 0) {
    return (
      <li className="border-b border-border/60">
        <LocalizedClientLink
          href={`/categories/${category.handle}`}
          className={cn(ROW, "text-[15px] hover:bg-muted")}
        >
          {category.name}
        </LocalizedClientLink>
      </li>
    )
  }

  return (
    <li className="border-b border-border/60">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={panelId}
        className={cn(
          ROW,
          "text-left text-[15px] hover:bg-muted",
          open && "font-semibold"
        )}
      >
        {category.name}
        <PlusMinusIcon
          open={open}
          className={cn(
            "shrink-0 transition-colors duration-150",
            EASE,
            open ? "text-foreground" : "text-muted-foreground"
          )}
        />
      </button>
      {/* Rows animate from 0fr to 1fr so the panel opens to its own height. */}
      <div
        id={panelId}
        inert={!open}
        className={cn(
          "grid transition-[grid-template-rows,opacity] duration-200",
          EASE,
          open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        )}
      >
        <div className="overflow-hidden">
          <ul className="flex flex-col gap-2.5 px-5 pb-4 pt-1.5 text-muted-foreground">
            {[category, ...items].map((item) => (
              <li key={item.id}>
                <LocalizedClientLink
                  href={`/categories/${item.handle}`}
                  className={cn(
                    "flex items-baseline justify-between text-sm hover:text-foreground",
                    HOVER
                  )}
                >
                  {item.id === category.id ? `All ${category.name}` : item.name}
                  {item.products && (
                    <span className="font-mono text-xs">
                      {item.id === category.id ? total : item.products.length}
                    </span>
                  )}
                </LocalizedClientLink>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </li>
  )
}

const PERIOD_LABEL: Record<SpendingPeriod, string> = {
  none: "Budget",
  daily: "Daily budget",
  weekly: "Weekly budget",
  monthly: "Monthly budget",
  quarterly: "Quarterly budget",
  yearly: "Yearly budget",
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("")

function AccountCard({
  customer,
  cart,
  currencyCode,
  credit,
}: {
  customer: B2BCustomer | null
  cart: B2BCart | null
  currencyCode: string | null
  credit: StoreCompanyCredit | null
}) {
  const { spending } = useSpending(
    cart ?? (currencyCode ? { currency_code: currencyCode } : null),
    customer
  )
  const company = customer?.employee?.company

  if (company) {
    const terms =
      credit?.status === "active" ? `Trade · Net ${credit.terms_days}` : "Trade"
    return (
      <div className="flex flex-col gap-3 rounded-[calc(var(--radius)*2.5)] bg-muted p-4">
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden
            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground"
          >
            {initials(company.name)}
          </span>
          <div className="flex min-w-0 flex-col gap-0.5">
            <p className="truncate text-sm font-semibold">{company.name}</p>
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
              {terms}
            </p>
          </div>
        </div>
        {spending && spending.limit !== null && (
          <Budget spending={spending} limit={spending.limit} />
        )}
      </div>
    )
  }

  if (customer) return null

  return (
    <div className="flex flex-col gap-3 rounded-[calc(var(--radius)*2.5)] bg-muted p-4">
      <p className="text-sm font-semibold">Buying for a business?</p>
      <ul className="flex flex-col gap-1 text-[13px]">
        {[
          "Company pricing",
          "Pay on invoice",
          "Approvals and team budgets",
        ].map((perk) => (
          <li key={perk} className="flex items-center gap-2">
            <CheckIcon className="text-primary" />
            {perk}
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <LocalizedClientLink
          href="/account"
          className="flex flex-1 justify-center rounded-[calc(var(--radius)*2.5)] bg-secondary px-4 py-2.5 text-sm font-semibold text-secondary-foreground hover:bg-secondary/90"
        >
          Open trade account
        </LocalizedClientLink>
        <LocalizedClientLink
          href="/account"
          className="rounded-[calc(var(--radius)*2.5)] border border-border bg-card px-4 py-2.5 text-sm font-semibold hover:bg-background"
        >
          Sign in
        </LocalizedClientLink>
      </div>
    </div>
  )
}

function Budget({
  spending,
  limit,
}: {
  spending: EmployeeSpending
  limit: number
}) {
  const remaining = spending.remaining ?? 0
  const format = (amount: number) =>
    convertToLocale({
      amount,
      currency_code: spending.currency_code,
      maximumFractionDigits: 0,
    })
  const percent = limit > 0 ? Math.min(100, (remaining / limit) * 100) : 0

  return (
    <>
      <div className="flex items-start justify-between text-[13px]">
        <span className="text-muted-foreground">
          {PERIOD_LABEL[spending.period]}
        </span>
        <span className="font-medium">
          {format(remaining)} of {format(limit)} left
        </span>
      </div>
      <div
        role="progressbar"
        aria-label="Budget left"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(percent)}
        className="h-1.5 overflow-hidden rounded-full bg-border"
      >
        <div
          className="h-full rounded-full bg-primary"
          style={{ width: `${percent}%` }}
        />
      </div>
    </>
  )
}

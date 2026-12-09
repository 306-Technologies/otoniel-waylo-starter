import { STORE_NAME } from "@/lib/brand"
import { FEATURES } from "@/lib/features"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import StoreMark from "@/modules/layout/components/store-mark"
import type { StoreCompanyCredit } from "@/types"
import type { HttpTypes } from "@medusajs/types"

const LABEL =
  "font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-muted-foreground"
const LINK =
  "text-sm transition-colors duration-150 ease-emphasized hover:text-muted-foreground motion-reduce:transition-none"

type Column = { title: string; links: { label: string; href: string }[] }

/** Brand, link columns and the payment terms the buyer has, in a card like the rest of the page. */
export default function Footer({
  categories,
  credit,
}: {
  categories: HttpTypes.StoreProductCategory[]
  credit: StoreCompanyCredit | null
}) {
  const columns: Column[] = [
    {
      title: "Shop",
      links: categories
        .filter((category) => !category.parent_category_id)
        .slice(0, 5)
        .map((category) => ({
          label: category.name,
          href: `/categories/${category.handle}`,
        })),
    },
    {
      title: "Account",
      links: [
        { label: "Orders", href: "/account/orders" },
        ...(FEATURES.quotes
          ? [{ label: "Quotes", href: "/account/quotes" }]
          : []),
        ...(FEATURES.approvals
          ? [{ label: "Approvals", href: "/account/approvals" }]
          : []),
        { label: "Company", href: "/account/company" },
      ],
    },
  ].filter((column) => column.links.length > 0)

  return (
    <footer className="flex flex-col gap-10 rounded-[calc(var(--radius)*4.5)] bg-card px-6 pb-7 pt-10 text-card-foreground shadow-[0px_10px_30px_-10px_rgba(26,20,13,0.06),0px_1px_2px_0px_rgba(26,20,13,0.05)] small:px-10">
      <div className="flex flex-col justify-between gap-10 small:flex-row">
        <LocalizedClientLink
          href="/"
          className="flex w-fit items-center gap-x-2.5 self-start"
        >
          <StoreMark size="lg" />
        </LocalizedClientLink>

        <nav
          aria-label="Footer"
          className="grid grid-cols-2 gap-x-[72px] gap-y-8 xsmall:flex"
        >
          {columns.map((column) => (
            <div key={column.title} className="flex flex-col gap-2.5">
              <h2 className={LABEL}>{column.title}</h2>
              <ul className="flex flex-col gap-2.5">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <LocalizedClientLink href={link.href} className={LINK}>
                      {link.label}
                    </LocalizedClientLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className="flex flex-col justify-between gap-4 border-t border-border/60 pt-5 xsmall:flex-row xsmall:items-center">
        <p className={LABEL}>
          © {new Date().getFullYear()} {STORE_NAME}
        </p>
        {credit?.status === "active" && (
          <ul aria-label="Payment options" className="flex flex-wrap gap-1.5">
            <li className="rounded-sm border border-border/60 px-2 py-1 font-mono text-[9.5px] font-medium uppercase tracking-[0.08em]">
              Invoice · Net {credit.terms_days}
            </li>
          </ul>
        )}
      </div>
    </footer>
  )
}

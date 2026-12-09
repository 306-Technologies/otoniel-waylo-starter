import { retrieveStoreSettings } from "@/lib/data/b2b-settings"
import { retrieveCustomer } from "@/lib/data/customer"
import { catalogAccess, isApprovedBuyer } from "@/lib/util/catalog-access"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import NotFound from "@/modules/common/components/not-found"
import StoreMark from "@/modules/layout/components/store-mark"
import { getCartApprovalStatus } from "@/lib/util/get-cart-approval-status"
import { cn } from "@waylo-commerce/ui/lib/utils"
import {
  Outlet,
  createFileRoute,
  redirect,
  useMatch,
} from "@tanstack/react-router"
import { ArrowLeftIcon, CheckIcon } from "lucide-react"
import { Fragment, type ReactNode } from "react"

export const Route = createFileRoute("/$countryCode/_checkout")({
  beforeLoad: async ({ params }) => {
    const [settings, customer] = await Promise.all([
      retrieveStoreSettings(),
      retrieveCustomer().catch(() => null),
    ])
    if (!catalogAccess(settings, isApprovedBuyer(customer)).canOrder) {
      throw redirect({
        to: "/$countryCode",
        params: { countryCode: params.countryCode },
      })
    }
  },
  component: () => <CheckoutLayout content={<Outlet />} />,
  notFoundComponent: () => <CheckoutLayout content={<NotFound />} />,
})

type StepState = "done" | "current" | "todo"

/** Cart, Details, Approval (when the cart needs it), Confirmed. */
const CheckoutSteps = () => {
  const cart = useMatch({
    from: "/$countryCode/_checkout/checkout",
    shouldThrow: false,
  })?.loaderData?.cart
  if (!cart) return null

  const { status, isPendingApproval, isApproved } = getCartApprovalStatus(cart)
  const withApproval = !!status?.approval.required || !!status?.approval.request
  const steps: { label: string; state: StepState }[] = [
    { label: "Cart", state: "done" },
    { label: "Details", state: isPendingApproval ? "done" : "current" },
    ...(withApproval
      ? [
          {
            label: "Approval",
            state: (isApproved
              ? "done"
              : isPendingApproval
              ? "current"
              : "todo") as StepState,
          },
        ]
      : []),
    { label: "Confirmed", state: "todo" },
  ]

  return (
    <ol
      aria-label="Checkout progress"
      className="hidden items-center medium:flex"
    >
      {steps.map((step, index) => (
        <Fragment key={step.label}>
          {index > 0 && <li aria-hidden className="mx-4 h-px w-14 bg-border" />}
          <li
            aria-current={step.state === "current" ? "step" : undefined}
            className={cn(
              "flex items-center gap-2.5 text-sm font-medium",
              step.state === "todo" && "text-muted-foreground"
            )}
          >
            <span
              className={cn(
                "flex size-6 items-center justify-center rounded-full font-mono text-2xs",
                step.state === "done" && "bg-foreground text-background",
                step.state === "current" &&
                  "bg-primary text-primary-foreground",
                step.state === "todo" && "border border-input"
              )}
            >
              {step.state === "done" ? (
                <CheckIcon aria-hidden size={12} />
              ) : (
                index + 1
              )}
            </span>
            {step.label}
          </li>
        </Fragment>
      ))}
    </ol>
  )
}

/** Figma "Checkout header": store mark, progress, and back to the cart. */
function CheckoutLayout({ content }: { content: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-4 bg-background p-4">
      <header className="flex h-16 items-center justify-between gap-6 rounded-3xl bg-card px-6">
        <LocalizedClientLink href="/" className="flex items-center gap-x-2">
          <StoreMark heading />
        </LocalizedClientLink>
        <CheckoutSteps />
        <LocalizedClientLink
          href="/cart"
          className="flex items-center gap-1.5 text-ui text-muted-foreground hover:text-foreground"
        >
          <ArrowLeftIcon aria-hidden size={14} />
          Back to cart
        </LocalizedClientLink>
      </header>
      <main className="relative" data-testid="checkout-container">
        {content}
      </main>
    </div>
  )
}

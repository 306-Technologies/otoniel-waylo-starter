import { cn } from "@waylo-commerce/ui/lib/utils"
import { CatalogAccessProvider } from "@/lib/context/catalog-access-context"
import { retrieveStoreSettings } from "@/lib/data/b2b-settings"
import { retrieveCart } from "@/lib/data/cart"
import { listCategories } from "@/lib/data/categories"
import { retrieveCompanyCredit } from "@/lib/data/companies"
import { retrieveCustomer } from "@/lib/data/customer"
import { listCartFreeShippingPrices } from "@/lib/data/fulfillment"
import { getRegion } from "@/lib/data/regions"
import { catalogAccess, isApprovedBuyer } from "@/lib/util/catalog-access"
import { isTyping } from "@/modules/layout/components/kbd"
import CartMismatchBanner from "@/modules/layout/components/cart-mismatch-banner"
import Footer from "@/modules/layout/templates/footer"
import Sidebar, { EASE } from "@/modules/layout/templates/sidebar"
import TopBar from "@/modules/layout/templates/top-bar"
import FreeShippingPriceNudge from "@/modules/shipping/components/free-shipping-price-nudge"
import { StoreCart } from "@medusajs/types"
import NotFound from "@/modules/common/components/not-found"
import {
  Outlet,
  createFileRoute,
  redirect,
  useLocation,
} from "@tanstack/react-router"
import { useEffect, useState, type ReactNode } from "react"

// Under `login_to_view` a guest is sent to sign in from these; CMS pages and the account stay open.
const CATALOG_SECTIONS = ["store", "products", "categories", "cart"]

// The `medium` breakpoint, where the sidebar sits beside the page.
const DESKTOP = "(min-width: 1280px)"

export const Route = createFileRoute("/$countryCode/_main")({
  beforeLoad: async ({ params, location }) => {
    const [settings, customer] = await Promise.all([
      retrieveStoreSettings(),
      retrieveCustomer().catch(() => null),
    ])
    const access = catalogAccess(settings, isApprovedBuyer(customer))
    const section = location.pathname.split("/")[2] ?? ""
    if (access.signInToView && CATALOG_SECTIONS.includes(section)) {
      throw redirect({
        to: "/$countryCode/account",
        params: { countryCode: params.countryCode },
      })
    }
    return { catalogAccess: access }
  },
  loader: async ({ params, context }) => {
    const [customer, cart, region, menuCategories] = await Promise.all([
      retrieveCustomer().catch(() => null),
      context.catalogAccess.canOrder ? retrieveCart() : null,
      getRegion(params.countryCode),
      listCategories().catch(() => []),
    ])

    const [freeShippingPrices, credit] = await Promise.all([
      cart ? listCartFreeShippingPrices(cart.id) : [],
      customer?.employee ? retrieveCompanyCredit().catch(() => null) : null,
    ])

    return {
      customer,
      catalogAccess: context.catalogAccess,
      cart,
      region,
      menuCategories,
      freeShippingPrices,
      credit,
    }
  },
  component: () => <MainLayout content={<Outlet />} />,
  notFoundComponent: () => <MainLayout content={<NotFound />} />,
})

function MainLayout({ content }: { content: ReactNode }) {
  const { catalogAccess } = Route.useLoaderData()

  return (
    <CatalogAccessProvider value={catalogAccess}>
      <PageLayout content={content} />
    </CatalogAccessProvider>
  )
}

function PageLayout({ content }: { content: ReactNode }) {
  const { customer, cart, region, menuCategories, freeShippingPrices, credit } =
    Route.useLoaderData()

  // Desktop: the sidebar shows until collapsed. Mobile: it opens over the page.
  const [collapsed, setCollapsed] = useState(false)
  // The mobile menu remembers the page it opened on, so navigating closes it.
  const pathname = useLocation({ select: (location) => location.pathname })
  const [menuOpenOn, setMenuOpenOn] = useState<string | null>(null)
  const menuOpen = menuOpenOn === pathname
  const setMenuOpen = (open: boolean) => setMenuOpenOn(open ? pathname : null)

  useEffect(() => {
    if (!menuOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpenOn(null)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [menuOpen])

  // ⌘B / Ctrl+B opens and closes the sidebar, or the menu on small screens.
  // Text fields keep the shortcut for bold.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        !(event.metaKey || event.ctrlKey) ||
        event.shiftKey ||
        event.altKey ||
        event.key.toLowerCase() !== "b" ||
        isTyping(event)
      ) {
        return
      }
      event.preventDefault()
      if (window.matchMedia(DESKTOP).matches) {
        setCollapsed((value) => !value)
      } else {
        setMenuOpenOn((openOn) => (openOn === pathname ? null : pathname))
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [pathname])

  const sidebarProps = {
    categories: menuCategories,
    customer,
    cart,
    currencyCode: cart?.currency_code ?? region?.currency_code ?? null,
    credit,
  }

  return (
    <div className="flex min-h-screen gap-4 bg-background p-2 small:p-4">
      {/*
        Desktop. The slot narrows to nothing (its negative margin cancels the gap) while the
        panel slides out to the left, so the page widens in step. It stays mounted to animate.
      */}
      <div
        inert={collapsed}
        className={cn(
          "sticky top-4 hidden h-[calc(100vh-2rem)] shrink-0 transition-[width,margin-right] duration-300 medium:block",
          EASE,
          collapsed ? "-mr-4 w-0" : "mr-0 w-80"
        )}
      >
        <Sidebar
          {...sidebarProps}
          onClose={() => setCollapsed(true)}
          closeLabel="Collapse menu"
          className={cn(
            "h-full w-80 transition-[transform,opacity] duration-300",
            EASE,
            collapsed && "-translate-x-[calc(100%+1rem)] opacity-0"
          )}
        />
      </div>

      {/* Mobile: slides in over the page, behind a fading backdrop. */}
      <div
        inert={!menuOpen}
        className={cn(
          "fixed inset-0 z-50 medium:hidden",
          !menuOpen && "pointer-events-none"
        )}
      >
        <button
          type="button"
          aria-label="Close menu"
          tabIndex={-1}
          className={cn(
            "absolute inset-0 bg-foreground/30 backdrop-blur-sm transition-opacity duration-200",
            EASE,
            menuOpen ? "opacity-100" : "opacity-0"
          )}
          onClick={() => setMenuOpen(false)}
        />
        <Sidebar
          {...sidebarProps}
          onClose={() => setMenuOpen(false)}
          closeLabel="Close menu"
          className={cn(
            "absolute inset-y-2 left-2 w-[min(20rem,calc(100vw-1rem))] transition-transform duration-300",
            EASE,
            !menuOpen && "-translate-x-[calc(100%+1rem)]"
          )}
        />
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <div className="sticky top-0 z-40 -mt-2  pt-2 small:-mt-4 small:pt-4">
          <TopBar
            regionId={region?.id}
            customer={customer}
            cart={cart}
            onOpenMenu={() =>
              collapsed && window.matchMedia(DESKTOP).matches
                ? setCollapsed(false)
                : setMenuOpen(true)
            }
            menuButtonClassName={cn(!collapsed && "medium:hidden")}
          />
        </div>

        {customer && cart && (
          <CartMismatchBanner customer={customer} cart={cart} />
        )}

        <div className="main-column flex-1">{content}</div>

        <Footer categories={menuCategories} credit={credit} />
      </div>

      {cart && freeShippingPrices && (
        <FreeShippingPriceNudge
          variant="popup"
          cart={cart as StoreCart}
          freeShippingPrices={freeShippingPrices}
        />
      )}
    </div>
  )
}

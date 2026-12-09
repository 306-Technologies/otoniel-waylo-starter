import { Heading } from "@waylo-commerce/ui/components/heading"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@waylo-commerce/ui/components/table"
import { Text } from "@waylo-commerce/ui/components/text"
import { Undo2Icon } from "lucide-react"
import { retrieveCustomer } from "@/lib/data/customer"
import { retrieveSavedCart } from "@/lib/data/saved-carts"
import { FEATURES } from "@/lib/features"
import { convertToLocale } from "@/lib/util/money"
import AccountSpinner from "@/modules/account/components/account-spinner"
import SavedCartActions from "@/modules/account/components/saved-carts/saved-cart-actions"
import Button from "@/modules/common/components/button"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { createFileRoute, notFound } from "@tanstack/react-router"

export const Route = createFileRoute("/$countryCode/_main/account/_dashboard/saved-carts/$id")({
  beforeLoad: ({ context }) => {
    if (!FEATURES.savedCarts || !context.catalogAccess.canOrder) {
      throw notFound()
    }
  },
  loader: async ({ params }) => {
    const [customer, savedCart] = await Promise.all([retrieveCustomer(), retrieveSavedCart(params.id)])
    if (!customer || !savedCart) {
      throw notFound()
    }
    return { savedCart, inCompany: customer.employee?.company.status === "active" }
  },
  head: ({ loaderData }) => (loaderData ? { meta: [{ title: loaderData.savedCart.name }] } : {}),
  pendingComponent: AccountSpinner,
  component: SavedCartPage,
})

function SavedCartPage() {
  const { savedCart, inCompany } = Route.useLoaderData()

  return (
    <div className="w-full flex flex-col gap-y-4" data-testid="saved-cart">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <LocalizedClientLink href="/account/saved-carts" data-testid="back-to-saved-carts">
          <Button variant="secondary">
            <Undo2Icon size={16} /> Back
          </Button>
        </LocalizedClientLink>
        <SavedCartActions savedCart={savedCart} inCompany={inCompany} />
      </div>
      <Heading>{savedCart.name}</Heading>
      <Text className="text-muted-foreground">
        Prices are the cart’s current prices and may change when it’s checked out.
      </Text>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Item</TableHead>
            <TableHead>SKU</TableHead>
            <TableHead className="text-right">Quantity</TableHead>
            <TableHead className="text-right">Unit price</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {savedCart.items.map((item) => (
            <TableRow key={item.id}>
              <TableCell>
                <span className="flex flex-col">
                  <span>{item.title}</span>
                  {item.variant_title && <span className="text-xs text-muted-foreground">{item.variant_title}</span>}
                </span>
              </TableCell>
              <TableCell className="font-mono">{item.sku ?? "-"}</TableCell>
              <TableCell className="text-right">{item.quantity}</TableCell>
              <TableCell className="text-right">
                {convertToLocale({ amount: item.unit_price, currency_code: savedCart.currency_code })}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

import { listFilterableAttributes } from "@/lib/data/product-attributes"
import { getRegion } from "@/lib/data/regions"
import SearchStoreTemplate from "@/modules/store/templates/search-store"
import { createFileRoute, notFound } from "@tanstack/react-router"

export const Route = createFileRoute("/$countryCode/_main/store")({
  loader: async ({ params }) => {
    const [region, attributes] = await Promise.all([
      getRegion(params.countryCode),
      listFilterableAttributes(),
    ])

    if (!region) {
      throw notFound()
    }

    return { region, attributes }
  },
  head: () => ({
    meta: [
      { title: "Store" },
      { name: "description", content: "Explore all of our products." },
    ],
  }),
  component: StorePage,
})

function StorePage() {
  const { region, attributes } = Route.useLoaderData()

  return <SearchStoreTemplate region={region} attributes={attributes} />
}

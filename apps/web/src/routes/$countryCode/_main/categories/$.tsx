import { STORE_NAME } from "@/lib/brand"
import { listCategories } from "@/lib/data/categories"
import { listFilterableAttributes } from "@/lib/data/product-attributes"
import { getRegion } from "@/lib/data/regions"
import { getBaseURL } from "@/lib/util/env"
import SearchStoreTemplate from "@/modules/store/templates/search-store"
import { createFileRoute, notFound } from "@tanstack/react-router"

export const Route = createFileRoute("/$countryCode/_main/categories/$")({
  loader: async ({ params }) => {
    const handle = params._splat ?? ""
    const [categories, region, attributes] = await Promise.all([
      listCategories(),
      getRegion(params.countryCode),
      listFilterableAttributes(),
    ])

    const currentCategory = categories.find(
      (category) => category.handle === handle
    )

    if (!currentCategory || !region) {
      throw notFound()
    }

    return { categories, currentCategory, handle, region, attributes }
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return {}
    }

    const { currentCategory, handle } = loaderData
    const title = currentCategory.name

    return {
      meta: [
        { title: `${title} | ${STORE_NAME}` },
        {
          name: "description",
          content: currentCategory.description ?? `${title} category.`,
        },
      ],
      links: [{ rel: "canonical", href: new URL(handle, getBaseURL()).href }],
    }
  },
  component: CategoryPage,
})

function CategoryPage() {
  const { categories, currentCategory, region, attributes } =
    Route.useLoaderData()

  return (
    <SearchStoreTemplate
      region={region}
      attributes={attributes}
      category={{ categories, current: currentCategory }}
    />
  )
}

import { STORE_NAME } from "@/lib/brand"
import AiSlot from "@/modules/ai-slots/ai-slot"
import { cmsPageHead } from "@/lib/cms/head"
import { getCmsPage } from "@/lib/data/cms-pages"
import { listFeaturedProducts } from "@/lib/data/products"
import CmsPage from "@/modules/cms/templates/cms-page"
import CmsPreviewPage from "@/modules/cms/templates/cms-preview-page"
import FeaturedProducts from "@/modules/home/components/featured-products"
import Hero from "@/modules/home/components/hero"
import { createFileRoute } from "@tanstack/react-router"

const CODE_HOME_META = [
  { title: STORE_NAME },
  {
    name: "description",
    content: "Browse the catalog and order for your company.",
  },
]

export const Route = createFileRoute("/$countryCode/_main/")({
  // The CMS page with slug `home`. Without one, or when the CMS doesn't answer, the home page
  // built in code renders instead (ADR 0017), so a CMS outage never costs the home page.
  loader: async ({ params, context }) => {
    const cms = await getCmsPage("home", params.countryCode)
    if (cms.status === "found") return { kind: "cms" as const, ...cms }
    // A guest of a catalog behind a login gets the home page without products.
    const featured = context.catalogAccess.signInToView
      ? { collections: [], region: null }
      : await listFeaturedProducts(params.countryCode)
    return { kind: "code" as const, ...featured }
  },
  head: ({ loaderData }) =>
    loaderData?.kind === "cms"
      ? cmsPageHead(loaderData.page, { home: true })
      : { meta: CODE_HOME_META },
  component: Home,
})

function Home() {
  const data = Route.useLoaderData()

  if (data.kind === "cms") {
    return data.preview ? (
      <CmsPreviewPage
        // A new page gets fresh live-preview state, not the last page's draft.
        key={data.page.id}
        page={data.page}
        commerce={data.commerce}
        region={data.region}
        serverURL={data.preview.serverURL}
      />
    ) : (
      <>
        <CmsPage page={data.page} commerce={data.commerce} region={data.region} />
        <div className="content-container pb-4">
          <AiSlot slot={{ placement: "home" }} />
        </div>
      </>
    )
  }

  return (
    <div className="content-container pb-4">
      <AiSlot slot={{ placement: "home" }} />
    </div>
  )
}

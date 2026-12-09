import { cmsPageHead } from "@/lib/cms/head"
import { getCmsPage } from "@/lib/data/cms-pages"
import CmsPage from "@/modules/cms/templates/cms-page"
import CmsPreviewPage from "@/modules/cms/templates/cms-preview-page"
import { createFileRoute, notFound, redirect } from "@tanstack/react-router"

// A CMS page at /<countryCode>/<slug>. Storefront routes (store, products, ...) match first;
// their slugs are reserved in the content contract.
export const Route = createFileRoute("/$countryCode/_main/$slug")({
  loader: async ({ params }) => {
    if (params.slug === "home") {
      throw redirect({
        to: "/$countryCode",
        params: { countryCode: params.countryCode },
        statusCode: 301,
      })
    }
    const cms = await getCmsPage(params.slug, params.countryCode)
    if (cms.status === "missing") throw notFound()
    // The CMS didn't answer: an error page, not a 404 that crawlers would act on.
    if (cms.status === "unavailable") throw new Error("Content is unavailable")
    return cms
  },
  head: ({ loaderData }) =>
    loaderData ? cmsPageHead(loaderData.page, { home: false }) : {},
  component: SlugPage,
  errorComponent: PageUnavailable,
})

function SlugPage() {
  const { page, commerce, region, preview } = Route.useLoaderData()
  return preview ? (
    <CmsPreviewPage
      // A new page gets fresh live-preview state, not the last page's draft.
      key={page.id}
      page={page}
      commerce={commerce}
      region={region}
      serverURL={preview.serverURL}
    />
  ) : (
    <CmsPage page={page} commerce={commerce} region={region} />
  )
}

function PageUnavailable() {
  return (
    <div className="content-container flex min-h-[50vh] flex-col items-start justify-center gap-3 py-16">
      <h1 className="font-display text-3xl">This page didn&apos;t load</h1>
      <p className="text-muted-foreground">Please try again in a moment.</p>
    </div>
  )
}

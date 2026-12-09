import { handlePreviewData } from "@/lib/data/server/cms-preview-routes"
import { createFileRoute } from "@tanstack/react-router"

// useLivePreview's request handler posts here, never to the CMS.
export const Route = createFileRoute("/preview/data")({
  server: {
    handlers: {
      POST: ({ request }) => handlePreviewData(request),
    },
  },
})

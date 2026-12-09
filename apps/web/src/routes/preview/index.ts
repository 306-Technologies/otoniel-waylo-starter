import { handlePreviewStart } from "@/lib/data/server/cms-preview-routes"
import { createFileRoute } from "@tanstack/react-router"

// Live preview entry from the CMS admin (docs/specs/content/README.md, "Preview").
export const Route = createFileRoute("/preview/")({
  server: {
    handlers: {
      GET: ({ request }) => handlePreviewStart(request),
    },
  },
})

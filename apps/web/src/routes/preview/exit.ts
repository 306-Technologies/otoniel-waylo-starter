import { handlePreviewExit } from "@/lib/data/server/cms-preview-routes"
import { createFileRoute } from "@tanstack/react-router"

// Clears preview cookies.
export const Route = createFileRoute("/preview/exit")({
  server: {
    handlers: {
      GET: ({ request }) => handlePreviewExit(request),
    },
  },
})

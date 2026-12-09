import { createFileRoute, notFound, rootRouteId } from "@tanstack/react-router"

export const Route = createFileRoute("/$countryCode/$")({
  loader: () => {
    throw notFound({ routeId: rootRouteId })
  },
})

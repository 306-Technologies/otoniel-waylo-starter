import { createFileRoute, notFound } from "@tanstack/react-router"

export const Route = createFileRoute("/$countryCode/_main/account/_dashboard")({
  beforeLoad: ({ context: { signedIn } }) => {
    if (!signedIn) {
      throw notFound()
    }
  },
})

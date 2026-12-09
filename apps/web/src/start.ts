import { countryCodeMiddleware } from "@/lib/middleware/country-code"
import { createCsrfMiddleware, createStart } from "@tanstack/react-start"

export const startInstance = createStart(() => ({
  requestMiddleware: [
    createCsrfMiddleware({ filter: (ctx) => ctx.handlerType === "serverFn" }),
    countryCodeMiddleware,
  ],
}))

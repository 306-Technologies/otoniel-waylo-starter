import { isRedirect } from "@tanstack/react-router"
import { getRouterInstance } from "@tanstack/react-start"

// Runs a server function that changes data, then reloads the active routes so
// the page shows the change. A redirect from the server navigates instead.
export const mutate = async <T>(call: () => Promise<T>): Promise<T> => {
  if (typeof window === "undefined") {
    return call()
  }

  const router = await getRouterInstance()

  try {
    const result = await call()
    await router.invalidate()
    return result
  } catch (error) {
    if (isRedirect(error)) {
      await router.navigate(router.resolveRedirect(error).options)
      // The page has moved on, so the caller never resumes.
      return new Promise<T>(() => {})
    }
    throw error
  }
}

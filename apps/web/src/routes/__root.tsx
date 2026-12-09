import { Text } from "@waylo-commerce/ui/components/text"
import { Toaster } from "@waylo-commerce/ui/components/toaster"
import { ArrowUpRightIcon } from "lucide-react"
import { getTheme } from "@/lib/data/theme"
import { SYSTEM_MODE_SCRIPT, iconLinks, themeAttributes } from "@/lib/theme"
import { NotFoundMeta } from "@/modules/common/components/not-found"
import appCss from "@/styles/globals.css?url"
import {
  HeadContent,
  Scripts,
  createRootRoute,
  useRouterState,
} from "@tanstack/react-router"
import { parseTheme } from "@waylo-commerce/ui/lib/themes"
import type { ReactNode } from "react"

export const Route = createRootRoute({
  head: ({ loaderData }) => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
    ],
    links: [{ rel: "stylesheet", href: appCss }, ...iconLinks(loaderData)],
  }),
  // Theme from the CMS, loaded once per visit rather than on every navigation.
  loader: () => getTheme(),
  staleTime: Infinity,
  shellComponent: RootDocument,
  notFoundComponent: RootNotFound,
})

function RootDocument({ children }: { children: ReactNode }) {
  // The shell also renders for errors, before the loader has data.
  // parseTheme also gives the match data a real type and returns the default when it's missing.
  const theme = parseTheme(
    useRouterState({
      select: (state) =>
        state.matches.find((match) => match.routeId === Route.id)?.loaderData,
    }),
  )

  return (
    // The system-mode script changes the class before React hydrates.
    <html lang="en" {...themeAttributes(theme)} suppressHydrationWarning>
      <head>
        {theme.mode === "system" && (
          <script dangerouslySetInnerHTML={{ __html: SYSTEM_MODE_SCRIPT }} />
        )}
        <HeadContent />
      </head>
      <body>
        <main className="relative">{children}</main>
        <Toaster className="z-[99999]" position="bottom-center" />
        <Scripts />
      </body>
    </html>
  )
}

function RootNotFound() {
  return (
    <div className="flex flex-col gap-4 items-center justify-center min-h-[calc(100vh-64px)]">
      <NotFoundMeta />
      <h1 className="text-2xl-semi text-foreground">Page not found</h1>
      <p className="text-small-regular text-foreground">
        The page you tried to access does not exist.
      </p>
      <a className="flex gap-x-1 items-center group" href="/">
        <Text className="text-accent-foreground">Go to frontpage</Text>
        <ArrowUpRightIcon size={14}
          className="group-hover:rotate-45 ease-in-out duration-150"
          color="var(--fg-interactive)"
        />
      </a>
    </div>
  )
}

import type { ComponentType } from "react"

/**
 * What an account page shows in the shared account header (Figma "Account page · Workshop"):
 * its title, plus optional components for the line under it and the buttons on the right.
 * Set it as the route's `staticData.accountHeader`. Those components read their own route's
 * loader data, so the header renders on the server with the page. Pages without one keep the
 * welcome title.
 */
export type AccountPageHeader = {
  title: string
  /** Replaces `title` when it depends on the page's data ("Order #3"). */
  Title?: ComponentType
  /** Beside the title, such as a status badge. */
  Badge?: ComponentType
  /** A link above the title back to the parent page. */
  back?: { href: string; label: string }
  Subtitle?: ComponentType
  Actions?: ComponentType
  /** The page lays out its own cards instead of sitting in the layout's single card. */
  ownCards?: boolean
}

declare module "@tanstack/react-router" {
  interface StaticDataRouteOption {
    accountHeader?: AccountPageHeader
  }
}

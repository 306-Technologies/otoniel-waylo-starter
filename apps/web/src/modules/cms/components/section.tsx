import type { Background } from "@/lib/cms/types"
import { createContext, useContext, type ReactNode } from "react"

// Theme tokens only (docs/conventions/storefront-ui.md), so blocks follow the theme and dark mode.
const BACKGROUND_CLASSES: Record<Background, string> = {
  default: "bg-background text-foreground",
  muted: "bg-muted text-foreground",
  dark: "bg-secondary text-secondary-foreground",
  brand: "bg-primary text-primary-foreground",
}

const BackgroundContext = createContext<Background>("default")

/** The background of the section a component sits in. Links pick contrasting styles from it. */
export const useSectionBackground = () => useContext(BackgroundContext)

export default function Section({
  anchorId,
  background,
  children,
  className = "",
  label,
}: {
  anchorId: string | null
  background: Background
  children: ReactNode
  className?: string
  /** The section heading, for screen readers. */
  label?: string
}) {
  return (
    <BackgroundContext.Provider value={background}>
      <section
        id={anchorId ?? undefined}
        aria-label={label}
        className={`w-full scroll-mt-24 ${BACKGROUND_CLASSES[background]}`}
      >
        <div className={`content-container pb-12 small:pb-16 ${className}`}>
          {children}
        </div>
      </section>
    </BackgroundContext.Provider>
  )
}

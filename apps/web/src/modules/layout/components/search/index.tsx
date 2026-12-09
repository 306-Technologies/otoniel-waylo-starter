import { PRODUCT_INDEX_NAME, searchClient } from "@/lib/search-client"
import { cn } from "@waylo-commerce/ui/lib/utils"
import type { SearchClient } from "instantsearch.js"
import { useLocation } from "@tanstack/react-router"
import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { Configure, InstantSearch } from "react-instantsearch"

import { SearchIcon } from "@/modules/layout/components/icons"
import Kbd, { useModifierKey } from "@/modules/layout/components/kbd"

import SearchPanel from "./panel"

const HITS_PER_PAGE = 8

/**
 * The top bar's search field. Opening it swaps the button for a live field and drops the
 * search panel under the top bar, which the top bar positions and raises over a scrim.
 */
const Search = ({
  regionId,
  signedIn,
  canShop,
  open,
  onOpenChange,
}: {
  regionId: string | undefined
  signedIn: boolean
  /** False hides Add; checkout is refused without the `shop` permission. */
  canShop: boolean
  open: boolean
  onOpenChange: (open: boolean) => void
}) => {
  const pathname = useLocation({ select: (location) => location.pathname })
  const modifier = useModifierKey()
  const buttonRef = useRef<HTMLButtonElement>(null)
  // True while the panel plays its exit animation, before it unmounts.
  const [closing, setClosing] = useState(false)

  const openPanel = () => {
    setClosing(false)
    onOpenChange(true)
  }

  // Unmounts the panel and puts focus back on the field's button.
  const finishClose = () => {
    setClosing(false)
    refocus.current = true
    onOpenChange(false)
  }

  // Focus the button once it's back on the page, after the panel has unmounted.
  const refocus = useRef(false)
  useEffect(() => {
    if (!open && refocus.current) {
      refocus.current = false
      buttonRef.current?.focus()
    }
  }, [open])

  // Plays the exit animation, which calls `finishClose` when it ends. With reduced motion
  // there's no animation to wait for.
  const close = () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finishClose()
    } else {
      setClosing(true)
    }
  }

  // Close the panel at once when a result navigates.
  useEffect(() => {
    onOpenChange(false)
  }, [pathname, onOpenChange])

  // ⌘K / Ctrl+K opens search from anywhere; Escape closes it wherever focus is.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        openPanel()
      } else if (event.key === "Escape" && open) {
        close()
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  })

  if (open) {
    return (
      <>
        {createPortal(
          // Dims the page under the top bar; a click outside closes the panel.
          <div
            aria-hidden
            onClick={close}
            className={cn(
              "fixed inset-0 z-30 bg-black/30 motion-reduce:animate-none",
              closing
                ? "animate-out fade-out-0 fill-mode-forwards duration-150"
                : "animate-in fade-in-0 duration-200"
            )}
          />,
          document.body
        )}
        <InstantSearch
          indexName={PRODUCT_INDEX_NAME}
          searchClient={searchClient as unknown as SearchClient}
          future={{ preserveSharedStateOnUnmount: true }}
        >
          <Configure hitsPerPage={HITS_PER_PAGE} />
          <SearchPanel
            regionId={regionId}
            signedIn={signedIn}
            canShop={canShop}
            closing={closing}
            onClose={close}
            onClosed={finishClose}
          />
        </InstantSearch>
      </>
    )
  }

  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={openPanel}
      aria-label="Search for products"
      title="Search for products"
      aria-keyshortcuts="Meta+K Control+K"
      aria-haspopup="listbox"
      className="flex h-10 w-full items-center gap-2.5 rounded-[calc(var(--radius)*2.5)] bg-muted pl-3.5 pr-2.5 text-left text-sm text-muted-foreground outline-none hover:bg-muted/80 focus-visible:shadow-focus"
      data-testid="nav-search-button"
    >
      <SearchIcon className="shrink-0" />
      <span className="min-w-0 flex-1 truncate">
        Search products, SKUs or categories…
      </span>
      <Kbd keys={[modifier, "K"]} className="hidden small:inline-flex" />
    </button>
  )
}

export default Search

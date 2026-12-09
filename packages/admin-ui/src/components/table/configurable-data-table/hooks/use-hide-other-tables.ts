import { useEffect } from "react"

/** Medusa `Container` classes used by the dashboard's native list tables. */
export const NATIVE_TABLE_SELECTOR =
  ".shadow-elevation-card-rest.bg-ui-bg-base.w-full.rounded-lg.divide-y.p-0"

/**
 * Hides the native list table on a page whose list is replaced by a
 * configurable table rendered in a `*.list.before` widget zone. Elements with
 * `targetId` (our table) stay visible.
 */
export const useHideOtherTables = (
  targetId: string,
  selector: string = NATIVE_TABLE_SELECTOR
) => {
  useEffect(() => {
    const hidden: HTMLElement[] = []

    const hide = () => {
      document.querySelectorAll<HTMLElement>(selector).forEach((element) => {
        if (element.id !== targetId && element.style.display !== "none") {
          element.style.display = "none"
          hidden.push(element)
        }
      })
    }

    hide()

    // The native table can mount after the widget; keep hiding it as the
    // page renders.
    const observer = new MutationObserver(hide)
    observer.observe(document.body, { childList: true, subtree: true })

    return () => {
      observer.disconnect()
      hidden.forEach((element) => {
        element.style.display = ""
      })
    }
  }, [targetId, selector])
}

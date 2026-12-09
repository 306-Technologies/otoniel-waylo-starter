import { canViewPage } from "../../access/decide-access"
import { sdk } from "./sdk"
import type { AccessMeResponse } from "../features/access-control/types"

const APP_PREFIX = "/app"
const OVERLAY_ID = "waylo-access-denied"
const FALLBACK_SETTINGS_PAGE = "/settings/profile"
const REFRESH_MS = 60_000
// Dashboard internals (2.22): the sidebar is an `aside`, and each group
// (heading plus links) is a `div.py-3` inside it. Recheck on upgrade.
const SIDEBAR = "aside"
const SIDEBAR_SECTION = "aside div.py-3, nav div.py-3"
const SIGNED_OUT_PAGES = ["/login", "/reset-password", "/invite"]

type GuardState = {
  access: { is_super_admin: boolean; granted: string[] }
  role_names: string[]
  loaded_at: number
}

let state: GuardState | null = null
let loading: Promise<void> | null = null
let scheduled = false
let installed = false

const pagePathOf = (href: string | null): string | null => {
  if (!href) {
    return null
  }
  const path = href.split(/[?#]/)[0]
  if (path !== APP_PREFIX && !path.startsWith(`${APP_PREFIX}/`)) {
    return null
  }
  return path.slice(APP_PREFIX.length) || "/"
}

const isSignedOutPage = (page: string | null) =>
  !page || SIGNED_OUT_PAGES.some((prefix) => page.startsWith(prefix))

const loadAccess = (): Promise<void> => {
  loading ??= sdk.client
    .fetch<AccessMeResponse>("/admin/access-control/me")
    .then(({ access }) => {
      state = {
        access: { is_super_admin: access.is_super_admin, granted: access.granted },
        role_names: access.roles.map((role) => role.name),
        loaded_at: Date.now(),
      }
    })
    .catch(() => {
      state = null
    })
    .finally(() => {
      loading = null
      scheduleApply()
    })
  return loading
}

const sidebarRight = (): number => {
  const sidebar = document.querySelector<HTMLElement>(SIDEBAR)
  const rect = sidebar?.getBoundingClientRect()
  return rect && rect.width > 0 && rect.right > 0 ? rect.right : 0
}

const hideOverlay = () => document.getElementById(OVERLAY_ID)?.remove()

const showOverlay = (roleNames: string[]) => {
  const existing = document.getElementById(OVERLAY_ID)
  if (existing) {
    existing.style.left = `${sidebarRight()}px`
    return
  }

  const overlay = document.createElement("div")
  overlay.id = OVERLAY_ID
  Object.assign(overlay.style, {
    position: "fixed",
    inset: "0",
    left: `${sidebarRight()}px`,
    zIndex: "40",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "var(--bg-subtle)",
  })

  const card = document.createElement("div")
  Object.assign(card.style, {
    maxWidth: "420px",
    padding: "24px",
    borderRadius: "12px",
    background: "var(--bg-base)",
    boxShadow: "var(--elevation-card-rest)",
    color: "var(--fg-base)",
    textAlign: "center",
    font: "inherit",
  })

  const title = document.createElement("h2")
  title.textContent = "You don't have access to this page"
  Object.assign(title.style, { fontSize: "16px", fontWeight: "500", marginBottom: "8px" })

  const body = document.createElement("p")
  body.textContent = `Your role (${roleNames.join(", ") || "Viewer"}) can't open this page. Ask a Super Admin if you need access.`
  Object.assign(body.style, { fontSize: "13px", color: "var(--fg-subtle)" })

  card.append(title, body)
  overlay.append(card)
  document.body.append(overlay)
}

const navigateTo = (page: string) => {
  window.history.replaceState(window.history.state, "", `${APP_PREFIX}${page}`)
  window.dispatchEvent(new PopStateEvent("popstate"))
}

const apply = () => {
  scheduled = false
  const current = pagePathOf(window.location.pathname)

  if (isSignedOutPage(current)) {
    state = null
  }
  if (!current || isSignedOutPage(current) || !state) {
    hideOverlay()
    return
  }

  if (Date.now() - state.loaded_at > REFRESH_MS) {
    void loadAccess()
  }

  const { access } = state

  document
    .querySelectorAll<HTMLAnchorElement>(`a[href^="${APP_PREFIX}"]`)
    .forEach((link) => {
      const page = pagePathOf(link.getAttribute("href"))
      link.style.display = page && !canViewPage(access, page) ? "none" : ""
    })

  document.querySelectorAll<HTMLElement>(SIDEBAR_SECTION).forEach((section) => {
    const links = [
      ...section.querySelectorAll<HTMLAnchorElement>(`a[href^="${APP_PREFIX}"]`),
    ]
    const empty = links.length > 0 && links.every((link) => link.style.display === "none")
    section.style.display = empty ? "none" : ""
  })

  if (canViewPage(access, current)) {
    hideOverlay()
    return
  }

  if (current.startsWith("/settings") && canViewPage(access, FALLBACK_SETTINGS_PAGE)) {
    hideOverlay()
    navigateTo(FALLBACK_SETTINGS_PAGE)
    return
  }

  showOverlay(state.role_names)
}

function scheduleApply() {
  if (scheduled) {
    return
  }
  scheduled = true
  window.requestAnimationFrame(apply)
}

const onNavigation = () => {
  if (!state && !isSignedOutPage(pagePathOf(window.location.pathname))) {
    void loadAccess()
  }
  scheduleApply()
}

export const refreshPageGuard = (): void => {
  if (state) {
    void loadAccess()
  }
}


export const installPageGuard = () => {
  if (installed || typeof window === "undefined") {
    return
  }
  installed = true

  for (const method of ["pushState", "replaceState"] as const) {
    const original = window.history[method].bind(window.history)
    window.history[method] = (...args: Parameters<History["pushState"]>) => {
      original(...args)
      onNavigation()
    }
  }
  window.addEventListener("popstate", onNavigation)

  new MutationObserver(scheduleApply).observe(document.documentElement, {
    childList: true,
    subtree: true,
  })

  onNavigation()
}

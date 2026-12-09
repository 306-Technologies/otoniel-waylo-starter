import { useSyncExternalStore } from "react"

const subscribe = () => () => {}
const isApple = () => /Mac|iPhone|iPad/.test(navigator.platform)

/**
 * The shortcut modifier for this device: ⌘ on Apple devices, Ctrl elsewhere. The server
 * renders ⌘ and the browser corrects it after hydration.
 */
export function useModifierKey() {
  return useSyncExternalStore(
    subscribe,
    () => (isApple() ? "⌘" : "Ctrl"),
    () => "⌘"
  )
}

/** True when a key press belongs to a text field, so global shortcuts leave it alone. */
export function isTyping(event: KeyboardEvent) {
  const target = event.target
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
  )
}

// Modifier symbols draw small in a mono font, so they get a larger size than the letters.
const SYMBOLS = new Set(["⌘", "⇧", "⌥", "⌃"])

/** A keyboard shortcut hint, for example ⌘ B. */
export default function Kbd({
  keys,
  className,
}: {
  keys: string[]
  className?: string
}) {
  return (
    // Plain joins, not clx: tailwind-merge reads `text-muted-foreground` as a font size and
    // would drop the size class.
    <kbd
      className={[
        "inline-flex shrink-0 items-center gap-1 rounded-md border border-border bg-card px-1.5 py-0.5 font-mono text-sm font-normal leading-none text-muted-foreground shadow-sm",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {keys.map((key) => (
        <span
          key={key}
          className={
            SYMBOLS.has(key) ? "text-lg leading-none mt-px" : undefined
          }
        >
          {key}
        </span>
      ))}
    </kbd>
  )
}

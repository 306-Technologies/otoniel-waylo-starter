import { cn } from "@waylo-commerce/ui/lib/utils"
import { useMemo, useSyncExternalStore } from "react"
import { useRefinementList } from "react-instantsearch"

import FacetSection from "./facet-section"

export const OPTION_VALUES_ATTRIBUTE = "option_values"

const OPTION_VALUES_LIMIT = 200

/** Option titles shown as colour swatches rather than chips. */
const COLOUR_TITLES = new Set(["color", "colour"])

type OptionValue = {
  value: string
  label: string
  count: number
  isRefined: boolean
}

type OptionGroup = { title: string; values: OptionValue[] }

const splitOptionValue = (raw: string) => {
  const separatorIndex = raw.indexOf(":")

  if (separatorIndex <= 0) {
    return undefined
  }

  return {
    title: raw.slice(0, separatorIndex),
    label: raw.slice(separatorIndex + 1),
  }
}

export const optionSectionValue = (title: string) => `option:${title}`

// Option values are free text. A name the browser knows as a colour ("Navy", "Brown")
// becomes the swatch; anything else ("Heather grey") falls back to a chip.
const swatchColour = (label: string) => {
  const name = label.trim().toLowerCase().replace(/\s+/g, "")
  return CSS.supports("color", name) ? name : null
}

// `CSS.supports` only exists in the browser: the server renders chips, the client swaps in
// swatches after hydration.
const noop = () => () => {}
const useInBrowser = () =>
  useSyncExternalStore(
    noop,
    () => true,
    () => false
  )

const Chip = ({
  value,
  onClick,
}: {
  value: OptionValue
  onClick: () => void
}) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={value.isRefined}
    disabled={value.count === 0 && !value.isRefined}
    className={cn(
      "rounded-lg border px-2.5 py-1.5 font-mono text-xs font-medium outline-none transition-colors duration-150 focus-visible:shadow-focus",
      "disabled:cursor-not-allowed disabled:text-muted-foreground/60",
      value.isRefined
        ? "border-foreground bg-foreground text-background"
        : "border-border bg-card text-foreground hover:border-foreground"
    )}
    data-testid={`facet-option-${value.value}`}
  >
    {value.label}
  </button>
)

const Chips = ({
  values,
  refine,
}: {
  values: OptionValue[]
  refine: (value: string) => void
}) => (
  <div className="flex flex-wrap gap-1.5">
    {values.map((value) => (
      <Chip
        key={value.value}
        value={value}
        onClick={() => refine(value.value)}
      />
    ))}
  </div>
)

// Swatches only when every value is a colour the browser knows; a mix of dots and chips
// reads as broken, so otherwise the group stays as chips.
const Swatches = ({
  values,
  refine,
}: {
  values: OptionValue[]
  refine: (value: string) => void
}) => {
  const inBrowser = useInBrowser()
  const colours = values.map((value) =>
    inBrowser ? swatchColour(value.label) : null
  )
  if (colours.some((colour) => !colour)) {
    return <Chips values={values} refine={refine} />
  }

  const picked = values.filter((value) => value.isRefined)
  return (
    <>
      <div className="flex flex-wrap gap-2">
        {values.map((value, index) => (
          <button
            key={value.value}
            type="button"
            title={value.label}
            aria-label={value.label}
            aria-pressed={value.isRefined}
            onClick={() => refine(value.value)}
            className={cn(
              "grid size-8 place-items-center rounded-full outline-none focus-visible:shadow-focus",
              value.isRefined && "shadow-ring"
            )}
            data-testid={`facet-option-${value.value}`}
          >
            <span
              className="size-6 rounded-full shadow-card"
              style={{ backgroundColor: colours[index] ?? undefined }}
            />
          </button>
        ))}
      </div>
      {picked.length > 0 && (
        <p className="text-xs text-muted-foreground">
          {picked
            .map((value) => `${value.label} · ${value.count} products`)
            .join(", ")}
        </p>
      )}
    </>
  )
}

/** One filter group per product option (Colour as swatches, the rest as chips). */
const OptionValuesFacet = () => {
  const { items, refine } = useRefinementList({
    attribute: OPTION_VALUES_ATTRIBUTE,
    limit: OPTION_VALUES_LIMIT,
    sortBy: ["name:asc"],
  })

  const groups = useMemo(() => {
    const byTitle = new Map<string, OptionGroup>()

    for (const item of items) {
      const parsed = splitOptionValue(item.value)

      // A value the index wrote without an option title has no group to sit in.
      if (!parsed) {
        continue
      }

      const group = byTitle.get(parsed.title) ?? {
        title: parsed.title,
        values: [],
      }

      group.values.push({
        value: item.value,
        label: parsed.label,
        count: item.count,
        isRefined: item.isRefined,
      })
      byTitle.set(parsed.title, group)
    }

    return Array.from(byTitle.values())
  }, [items])

  return (
    <>
      {groups.map((group) => (
        <FacetSection
          key={group.title}
          value={optionSectionValue(group.title)}
          title={group.title}
          defaultOpen
        >
          {COLOUR_TITLES.has(group.title.toLowerCase()) ? (
            <Swatches values={group.values} refine={refine} />
          ) : (
            <Chips values={group.values} refine={refine} />
          )}
        </FacetSection>
      ))}
    </>
  )
}

export default OptionValuesFacet

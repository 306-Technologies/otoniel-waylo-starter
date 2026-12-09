import {
  Combobox as PrimitiveCombobox,
  ComboboxItem as PrimitiveComboboxItem,
  ComboboxPopover as PrimitiveComboboxPopover,
  ComboboxProvider as PrimitiveComboboxProvider,
} from "@ariakit/react"
import {
  CheckMini,
  MagnifyingGlassMini,
  Spinner,
  XMarkMini,
} from "@medusajs/icons"
import { Button, Text, clx } from "@medusajs/ui"
import { type ReactNode, useEffect, useRef, useState } from "react"

export type SearchComboboxProps<T> = {
  id?: string
  value: T | null
  onChange: (item: T | null) => void
  /** Results for the current search. The caller fetches them in `onSearchChange`. */
  items: T[]
  getKey: (item: T) => string
  /** One option in the list, for example `<PersonCell person={user} showEmail />`. */
  renderItem: (item: T) => ReactNode
  /** The picked item in the closed field. Defaults to `renderItem`. */
  renderValue?: (item: T) => ReactNode
  /** Called with the search text after the user stops typing. */
  onSearchChange: (query: string) => void
  /** Characters needed before searching. */
  minSearchLength?: number
  debounceMs?: number
  isLoading?: boolean
  isError?: boolean
  onRetry?: () => void
  placeholder?: string
  /** For example "No customers match." */
  emptyMessage?: string
  /** For example "Couldn't load customers." */
  errorMessage?: string
  disabled?: boolean
  "aria-invalid"?: boolean
}

const Status = ({ children }: { children: ReactNode }) => (
  <div className="flex items-center gap-x-2 rounded-[4px] px-2 py-1.5">
    {children}
  </div>
)

/** Single-select search over server results. Use it for every "find a customer / user / product" field. */
export const SearchCombobox = <T,>({
  id,
  value,
  onChange,
  items,
  getKey,
  renderItem,
  renderValue = renderItem,
  onSearchChange,
  minSearchLength = 2,
  debounceMs = 300,
  isLoading = false,
  isError = false,
  onRetry,
  placeholder = "Search",
  emptyMessage = "No results",
  errorMessage = "Couldn't load results.",
  disabled,
  "aria-invalid": ariaInvalid,
}: SearchComboboxProps<T>) => {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState("")
  const inputRef = useRef<HTMLInputElement>(null)

  const onSearchChangeRef = useRef(onSearchChange)
  onSearchChangeRef.current = onSearchChange
  useEffect(() => {
    const timer = setTimeout(
      () => onSearchChangeRef.current(search.trim()),
      debounceMs,
    )
    return () => clearTimeout(timer)
  }, [search, debounceMs])

  const tooShort = search.trim().length < minSearchLength
  const showValue = value !== null && !open
  const selectedKey = value === null ? "" : getKey(value)

  const select = (key: string) => {
    const item = items.find((candidate) => getKey(candidate) === key)
    if (item) {
      onChange(item)
      setSearch("")
      setOpen(false)
    }
  }

  return (
    <PrimitiveComboboxProvider
      open={open}
      setOpen={setOpen}
      value={search}
      setValue={setSearch}
      selectedValue={selectedKey}
      setSelectedValue={(key) => select(String(key))}
    >
      <div
        className={clx(
          "relative flex items-center overflow-hidden",
          "w-full rounded-md",
          "bg-ui-bg-field transition-fg shadow-borders-base",
          "has-[input:focus]:shadow-borders-interactive-with-active",
          "has-[[aria-invalid=true]]:shadow-borders-error",
          "has-[:disabled]:bg-ui-bg-disabled has-[:disabled]:cursor-not-allowed",
          showValue ? "min-h-8" : "h-8",
        )}
      >
        {!showValue && (
          <MagnifyingGlassMini className="pointer-events-none absolute left-2 text-ui-fg-muted" />
        )}
        {showValue && (
          <div className="pointer-events-none absolute inset-y-0 left-2 right-2 flex pe-8 items-center overflow-hidden">
            {renderValue(value)}
          </div>
        )}
        <PrimitiveCombobox
          id={id}
          ref={inputRef}
          autoSelect
          disabled={disabled}
          aria-invalid={ariaInvalid}
          placeholder={showValue ? undefined : placeholder}
          onFocus={() => setOpen(true)}
          className={clx(
            "txt-compact-small text-ui-fg-base placeholder:text-ui-fg-muted transition-fg size-full bg-transparent pe-8 pl-8 outline-none",
            "hover:bg-ui-bg-field-hover",
            showValue ? "h-12 cursor-pointer opacity-0" : "h-8",
          )}
        />
        {value !== null && !disabled && (
          <button
            type="button"
            aria-label="Clear"
            onClick={() => {
              onChange(null)
              setSearch("")
              inputRef.current?.focus()
            }}
            className="text-ui-fg-muted transition-fg hover:bg-ui-bg-base-hover absolute right-2 flex size-6 items-center justify-center rounded-[4px] outline-none"
          >
            <XMarkMini />
          </button>
        )}
      </div>
      <PrimitiveComboboxPopover
        gutter={4}
        sameWidth
        role="listbox"
        aria-busy={isLoading}
        className={clx(
          "shadow-elevation-flyout bg-ui-bg-base z-50 rounded-[8px] p-1",
          "max-h-[200px] overflow-y-auto",
          "data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95",
        )}
      >
        {tooShort ? (
          <Status>
            <Text size="small" leading="compact" className="text-ui-fg-subtle">
              Type at least {minSearchLength} characters.
            </Text>
          </Status>
        ) : isLoading ? (
          <Status>
            <Spinner className="text-ui-fg-muted animate-spin" />
            <Text size="small" leading="compact" className="text-ui-fg-subtle">
              Searching…
            </Text>
          </Status>
        ) : isError ? (
          <Status>
            <Text size="small" leading="compact" className="text-ui-fg-error">
              {errorMessage}
            </Text>
            {onRetry && (
              <Button size="small" variant="transparent" onClick={onRetry}>
                Try again
              </Button>
            )}
          </Status>
        ) : !items.length ? (
          <Status>
            <Text size="small" leading="compact" className="text-ui-fg-subtle">
              {emptyMessage}
            </Text>
          </Status>
        ) : (
          items.map((item) => {
            const key = getKey(item)
            return (
              <PrimitiveComboboxItem
                key={key}
                value={key}
                focusOnHover
                setValueOnClick={false}
                className="transition-fg bg-ui-bg-base data-[active-item=true]:bg-ui-bg-base-hover flex cursor-pointer items-center justify-between gap-x-2 rounded-[4px] px-2 py-1.5"
              >
                <div className="min-w-0">{renderItem(item)}</div>
                {key === selectedKey && (
                  <CheckMini className="shrink-0 text-ui-fg-interactive" />
                )}
              </PrimitiveComboboxItem>
            )
          })
        )}
      </PrimitiveComboboxPopover>
    </PrimitiveComboboxProvider>
  )
}

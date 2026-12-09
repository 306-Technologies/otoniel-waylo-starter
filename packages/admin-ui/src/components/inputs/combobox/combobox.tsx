import {
  Button,
  Combobox as PrimitiveCombobox,
  ComboboxDisclosure as PrimitiveComboboxDisclosure,
  ComboboxItem as PrimitiveComboboxItem,
  ComboboxItemCheck as PrimitiveComboboxItemCheck,
  ComboboxItemValue as PrimitiveComboboxItemValue,
  ComboboxPopover as PrimitiveComboboxPopover,
  ComboboxProvider as PrimitiveComboboxProvider,
  Separator as PrimitiveSeparator,
} from "@ariakit/react";
import {
  CheckMini,
  EllipseMiniSolid,
  PlusMini,
  Spinner,
  TrianglesMini,
  XMarkMini,
} from "@medusajs/icons";
import { clx, Text, Tooltip } from "@medusajs/ui";
import { matchSorter } from "match-sorter";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type ForwardedRef,
  type ReactNode,
  forwardRef,
  Fragment,
  useCallback,
  useDeferredValue,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";

type ComboboxOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

type Value = string[] | string;

const TABLUAR_NUM_WIDTH = 8;
const TAG_BASE_WIDTH = 28;

interface ComboboxProps<T extends Value = Value> extends Omit<
  ComponentPropsWithoutRef<"input">,
  "onChange" | "value"
> {
  value?: T;
  onChange?: (value?: T) => void;
  searchValue?: string;
  onSearchValueChange?: (value: string) => void;
  options: ComboboxOption[];
  fetchNextPage?: () => void;
  isFetchingNextPage?: boolean;
  isLoading?: boolean;
  onCreateOption?: (value: string) => void;
  noResultsPlaceholder?: ReactNode;
  allowClear?: boolean;
  forceHideInput?: boolean;
}

const ComboboxImpl = <T extends Value = Value>(
  {
    value: controlledValue,
    onChange,
    searchValue: controlledSearchValue,
    onSearchValueChange,
    options,
    className,
    placeholder,
    fetchNextPage,
    isFetchingNextPage,
    isLoading,
    onCreateOption,
    noResultsPlaceholder,
    allowClear,
    forceHideInput,
    ...inputProps
  }: ComboboxProps<T>,
  ref: ForwardedRef<HTMLInputElement>,
) => {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const comboboxRef = useRef<HTMLInputElement>(null);
  const listboxRef = useRef<HTMLDivElement>(null);

  useImperativeHandle(ref, () => comboboxRef.current as HTMLInputElement);

  const isValueControlled = controlledValue !== undefined;
  const isSearchControlled = controlledSearchValue !== undefined;

  const isArrayValue = Array.isArray(controlledValue);
  const emptyState = (isArrayValue ? [] : "") as T;

  const [uncontrolledSearchValue, setUncontrolledSearchValue] = useState(
    controlledSearchValue || "",
  );
  const defferedSearchValue = useDeferredValue(uncontrolledSearchValue);

  const [uncontrolledValue, setUncontrolledValue] = useState<T>(emptyState);

  const searchValue = isSearchControlled
    ? controlledSearchValue
    : uncontrolledSearchValue;
  const selectedValues = isValueControlled
    ? controlledValue
    : uncontrolledValue;

  const handleValueChange = (newValues?: T) => {
    const exists = options
      .filter((option) => !option.disabled)
      .find((option) => {
        if (isArrayValue) {
          return newValues?.includes(option.value);
        }

        return option.value === newValues;
      });

    if (!exists && onCreateOption && newValues) {
      onCreateOption(newValues as string);
    }

    if (!isValueControlled) {
      setUncontrolledValue(newValues || emptyState);
    }

    onChange?.(newValues);

    setUncontrolledSearchValue("");
  };

  const handleSearchChange = (query: string) => {
    setUncontrolledSearchValue(query);

    onSearchValueChange?.(query);
  };

  const matches = useMemo(() => {
    if (isSearchControlled) {
      return [];
    }

    if (forceHideInput) {
      return options;
    }

    return matchSorter(options, defferedSearchValue, {
      keys: ["label"],
    });
  }, [options, defferedSearchValue, isSearchControlled, forceHideInput]);

  const observer = useRef(
    new IntersectionObserver(
      (entries) => {
        const first = entries[0];

        if (first?.isIntersecting) {
          fetchNextPage?.();
        }
      },
      { threshold: 1 },
    ),
  );

  const lastOptionRef = useCallback(
    (node: HTMLDivElement) => {
      if (isFetchingNextPage) {
        return;
      }

      if (observer.current) {
        observer.current.disconnect();
      }

      if (node) {
        observer.current.observe(node);
      }
    },
    [isFetchingNextPage],
  );

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setUncontrolledSearchValue("");
    }

    setOpen(nextOpen);
  };

  const hasValue = selectedValues?.length > 0;

  const showTag = hasValue && isArrayValue;
  const showSelected = showTag && !searchValue && !open;

  const hideInput = forceHideInput || (!isArrayValue && hasValue && !open);
  const selectedLabel = options.find(
    (option) => option.value === selectedValues,
  )?.label;

  const hidePlaceholder = showSelected || open;

  const tagWidth = useMemo(() => {
    if (!Array.isArray(selectedValues)) {
      return TAG_BASE_WIDTH + TABLUAR_NUM_WIDTH;
    }

    const count = selectedValues.length;
    const digits = count.toString().length;

    return TAG_BASE_WIDTH + digits * TABLUAR_NUM_WIDTH;
  }, [selectedValues]);

  const results = useMemo(() => {
    return isSearchControlled ? options : matches;
  }, [matches, options, isSearchControlled]);

  return (
    <PrimitiveComboboxProvider
      open={open}
      setOpen={handleOpenChange}
      selectedValue={selectedValues}
      setSelectedValue={(value) => handleValueChange(value as T)}
      value={uncontrolledSearchValue}
      setValue={(query) => {
        startTransition(() => handleSearchChange(query));
      }}
    >
      <div
        className={clx(
          "relative flex cursor-pointer items-center gap-x-2 overflow-hidden",
          "h-8 w-full rounded-md",
          "bg-ui-bg-field transition-fg shadow-borders-base",
          "has-[input:focus]:shadow-borders-interactive-with-active",
          "has-[:invalid]:shadow-borders-error has-[[aria-invalid=true]]:shadow-borders-error",
          "has-[:disabled]:bg-ui-bg-disabled has-[:disabled]:text-ui-fg-disabled has-[:disabled]:cursor-not-allowed",
          className,
        )}
        style={
          {
            "--tag-width": `${tagWidth}px`,
          } as CSSProperties
        }
      >
        {showTag && (
          <Tooltip
            content={
              Array.isArray(selectedValues)
                ? selectedValues.join(", ")
                : selectedValues || ""
            }
            delayDuration={0}
          >
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                handleValueChange(
                  isArrayValue ? ([] as unknown as T) : undefined,
                );
              }}
              className="bg-ui-bg-base hover:bg-ui-bg-base-hover txt-compact-small-plus text-ui-fg-subtle focus-within:border-ui-fg-interactive transition-fg absolute start-0.5 top-0.5 z-[1] flex h-[28px] items-center rounded-[4px] border py-[3px] pe-1 ps-1.5 outline-none"
            >
              <span className="tabular-nums">{selectedValues.length}</span>

              <XMarkMini className="text-ui-fg-muted" />
            </button>
          </Tooltip>
        )}
        <div className="relative flex size-full items-center">
          {showSelected && (
            <div
              className={clx(
                "pointer-events-none absolute inset-y-0 flex size-full items-center",
                {
                  "start-[calc(var(--tag-width)+8px)]": showTag,
                  "start-2": !showTag,
                },
              )}
            >
              <Text size="small" leading="compact">
                Selected
              </Text>
            </div>
          )}
          {hideInput && (
            <div
              className={clx(
                "pointer-events-none absolute inset-y-0 flex size-full items-center overflow-hidden",
                {
                  "start-[calc(var(--tag-width)+8px)]": showTag,
                  "start-2": !showTag,
                },
              )}
            >
              <Text size="small" leading="compact" className="truncate">
                {selectedLabel}
              </Text>
            </div>
          )}
          <PrimitiveCombobox
            autoSelect
            ref={comboboxRef}
            onFocus={() => setOpen(true)}
            className={clx(
              "txt-compact-small text-ui-fg-base !placeholder:text-ui-fg-muted transition-fg size-full cursor-pointer bg-transparent pe-8 ps-2 outline-none focus:cursor-text",
              "hover:bg-ui-bg-field-hover",
              {
                "opacity-0": hideInput,
                "ps-2": !showTag,
                "ps-[calc(var(--tag-width)+8px)]": showTag,
              },
            )}
            placeholder={hidePlaceholder ? undefined : placeholder}
            {...inputProps}
          />
        </div>
        {allowClear && selectedValues && (
          <Button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              handleValueChange(undefined);
            }}
            className="hover:bg-ui-bg-base-hover txt-compact-small-plus text-ui-fg-subtle transition-fg absolute end-[28px] top-0.5 z-[1] flex h-[28px] items-center rounded-[4px] px-1.5 py-[2px] outline-none"
          >
            <XMarkMini className="mr-0.5 text-ui-fg-muted" />
            <span className="text-[1em]">Clear</span>
          </Button>
        )}
        <PrimitiveComboboxDisclosure
          render={(props) => {
            return (
              <button
                {...props}
                type="button"
                className="text-ui-fg-muted transition-fg hover:bg-ui-bg-field-hover absolute end-0 flex size-8 items-center justify-center rounded-r outline-none"
              >
                {isLoading ? (
                  <Spinner className="text-ui-fg-muted animate-spin" />
                ) : (
                  <TrianglesMini />
                )}
              </button>
            );
          }}
        />
      </div>
      <PrimitiveComboboxPopover
        gutter={4}
        sameWidth
        ref={listboxRef}
        role="listbox"
        className={clx(
          "shadow-elevation-flyout bg-ui-bg-base z-50 rounded-[8px] p-1",
          "max-h-[200px] overflow-y-auto",
          "data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95",
          "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95",
          "data-[side=bottom]:slide-in-from-top-2 data-[side=start]:slide-in-from-end-2 data-[side=end]:slide-in-from-start-2 data-[side=top]:slide-in-from-bottom-2",
        )}
        style={{
          pointerEvents: open ? "auto" : "none",
        }}
        aria-busy={isPending || isLoading}
      >
        {results.map(({ value, label, disabled }) => {
          const isDisabled = disabled || isLoading;

          return (
            <PrimitiveComboboxItem
              key={value}
              value={value}
              focusOnHover
              setValueOnClick={false}
              disabled={isDisabled}
              className={clx(
                "transition-fg bg-ui-bg-base data-[active-item=true]:bg-ui-bg-base-hover group flex cursor-pointer items-center gap-x-2 rounded-[4px] px-2 py-1",
                {
                  "text-ui-fg-disabled": isDisabled,
                  "bg-ui-bg-component": disabled,
                  "cursor-not-allowed opacity-60": isLoading && !disabled,
                },
              )}
            >
              <PrimitiveComboboxItemCheck className="flex !size-5 items-center justify-center">
                <div className="">
                  {isArrayValue ? <CheckMini /> : <EllipseMiniSolid />}
                </div>
              </PrimitiveComboboxItemCheck>
              <PrimitiveComboboxItemValue className="txt-compact-small">
                {label}
              </PrimitiveComboboxItemValue>
            </PrimitiveComboboxItem>
          );
        })}
        {!!fetchNextPage && <div ref={lastOptionRef} className="w-px" />}
        {isFetchingNextPage && (
          <div className="transition-fg bg-ui-bg-base flex items-center rounded-[4px] px-2 py-1.5">
            <div className="bg-ui-bg-component size-full h-5 w-full animate-pulse rounded-[4px]" />
          </div>
        )}
        {!results.length && isLoading && (
          <div className="flex items-center gap-x-2 rounded-[4px] px-2 py-1.5">
            <Spinner className="text-ui-fg-muted animate-spin" />
            <Text size="small" leading="compact" className="text-ui-fg-subtle">
              Loading...
            </Text>
          </div>
        )}
        {!isLoading &&
          !results.length &&
          (noResultsPlaceholder && !searchValue?.length ? (
            noResultsPlaceholder
          ) : (
            <div className="flex items-center gap-x-2 rounded-[4px] px-2 py-1.5">
              <Text
                size="small"
                leading="compact"
                className="text-ui-fg-subtle"
              >
                No results
              </Text>
            </div>
          ))}
        {!isLoading && !results.length && onCreateOption && (
          <Fragment>
            <PrimitiveSeparator className="bg-ui-border-base -mx-1" />
            <PrimitiveComboboxItem
              value={uncontrolledSearchValue}
              focusOnHover
              setValueOnClick={false}
              className="transition-fg bg-ui-bg-base data-[active-item=true]:bg-ui-bg-base-hover group mt-1 flex cursor-pointer items-center gap-x-2 rounded-[4px] px-2 py-1.5"
            >
              <PlusMini className="text-ui-fg-subtle" />
              <Text size="small" leading="compact">
                Create &quot;{searchValue}&quot;
              </Text>
            </PrimitiveComboboxItem>
          </Fragment>
        )}
      </PrimitiveComboboxPopover>
    </PrimitiveComboboxProvider>
  );
};

export const Combobox = forwardRef(ComboboxImpl) as <T extends Value = Value>(
  props: ComboboxProps<T> & { ref?: ForwardedRef<HTMLInputElement> },
) => ReturnType<typeof ComboboxImpl>;

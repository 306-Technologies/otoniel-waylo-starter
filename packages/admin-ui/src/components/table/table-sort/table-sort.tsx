import { DescendingSorting } from "@medusajs/icons";
import { DropdownMenu, IconButton } from "@medusajs/ui";
import { useSearchParams } from "react-router-dom";

import type { SortDirection, SortState, TableSortProps } from "./types";

const resolveKey = (key: string, prefix?: string) =>
  prefix ? `${prefix}_${key}` : key;

const parseState = (sortParam: string | null | undefined): SortState => {
  if (!sortParam) {
    return { dir: "asc" };
  }

  const dir: SortDirection = sortParam.startsWith("-") ? "desc" : "asc";
  const key = sortParam.replace(/^-/, "");

  return { key, dir };
};

export const TableSort = ({ keys, prefix, defaultOrder }: TableSortProps) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const orderKey = resolveKey("order", prefix);
  const offsetKey = resolveKey("offset", prefix);

  // Derived rather than held in state, so an external change to the URL — a
  // "Clear filters" press, a back navigation — is reflected in the menu.
  const state = parseState(searchParams.get(orderKey) ?? defaultOrder);

  const updateOrderParam = (next: SortState) => {
    setSearchParams(
      (prev) => {
        const params = new URLSearchParams(prev);

        if (!next.key) {
          params.delete(orderKey);
        } else {
          params.set(orderKey, next.dir === "asc" ? next.key : `-${next.key}`);
        }

        // Re-sorting changes which rows land on the current page.
        params.delete(offsetKey);
        return params;
      },
      { replace: true },
    );
  };

  const handleKeyChange = (value: string) => {
    updateOrderParam({ ...state, key: value });
  };

  const handleDirChange = (value: string) => {
    updateOrderParam({ ...state, dir: value as SortDirection });
  };

  return (
    <DropdownMenu>
      <DropdownMenu.Trigger asChild>
        <IconButton size="small">
          <DescendingSorting />
        </IconButton>
      </DropdownMenu.Trigger>
      <DropdownMenu.Content className="z-[1]" align="end">
        <DropdownMenu.RadioGroup
          value={state.key}
          onValueChange={handleKeyChange}
        >
          {keys.map((sortKey) => (
            <DropdownMenu.RadioItem
              key={sortKey.key}
              value={sortKey.key}
              onSelect={(event) => event.preventDefault()}
            >
              {sortKey.label}
            </DropdownMenu.RadioItem>
          ))}
        </DropdownMenu.RadioGroup>
        <DropdownMenu.Separator />
        <DropdownMenu.RadioGroup
          value={state.dir}
          onValueChange={handleDirChange}
        >
          <DropdownMenu.RadioItem
            className="flex items-center justify-between"
            value="asc"
            onSelect={(event) => event.preventDefault()}
          >
            Ascending
            <DropdownMenu.Label>1 - 30</DropdownMenu.Label>
          </DropdownMenu.RadioItem>
          <DropdownMenu.RadioItem
            className="flex items-center justify-between"
            value="desc"
            onSelect={(event) => event.preventDefault()}
          >
            Descending
            <DropdownMenu.Label>30 - 1</DropdownMenu.Label>
          </DropdownMenu.RadioItem>
        </DropdownMenu.RadioGroup>
      </DropdownMenu.Content>
    </DropdownMenu>
  );
};

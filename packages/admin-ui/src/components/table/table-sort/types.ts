export type SortKey = {
  key: string;
  label: string;
};

export type SortDirection = "asc" | "desc";

export type SortState = {
  key?: string;
  dir: SortDirection;
};

export type TableSortProps = {
  keys: SortKey[];
  /** Namespace, matching the table's other params, when a route has more than one table. */
  prefix?: string;
  defaultOrder?: string;
};

export * from "./layouts/two-column";
export * from "./components/section-row";
export * from "./components/order-summary";
export * from "./components/action-menu";
export * from "./components/page-header";
export * from "./components/empty-state";
export * from "./components/table/table-filter";
export * from "./components/table/table-query-state";
export * from "./components/table/table-sort";
export * from "./components/table/table-toolbar";
export * from "./components/table/use-table-query-params";
export * from "./components/table/serialize-filtering";
export * from "./components/table/configurable-data-table";
export { Field, type FieldProps } from "./components/field";
export * from "./components/common/product-preview";
export * from "./components/common/dropzone";
export * from "./components/data-grid";
export * from "./components/inputs";
export * from "./components/modals";
export * from "./components/forms";
export * from "./components/sortable-list";
export * from "./components/person";
export * from "./components/address";

export const formatDateTime = (value?: string | null) => {
  if (!value) {
    return "-";
  }

  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
};

export const formatNullableNumber = (value?: number | null) =>
  value == null ? "-" : String(value);

export const formatPercent = (value?: number | null) =>
  value == null ? "-" : `${value}%`;

export const humanizeStatus = (value: string) => value.replace(/_/g, " ");

export const formatRelativeTime = (iso: string) => {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const diffMs = Date.now() - then;
  const min = Math.floor(diffMs / 60_000);
  if (min < 1) return "Just now";
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.floor(hr / 24);
  if (day < 7) return `${day}d ago`;
  return new Date(iso).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

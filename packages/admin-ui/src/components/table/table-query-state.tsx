import { ExclamationCircle } from "@medusajs/icons";
import { Button, Skeleton, Text } from "@medusajs/ui";
import { type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import type { FilterDef } from "./table-filter";

type TableQueryStateProps<T> = {
  isLoading: boolean;
  isError: boolean;
  error?: unknown;
  data: T[] | null | undefined;
  hasActiveFilters?: boolean;
  filterDefs?: FilterDef[];
  filterParamPrefix?: string;
  emptyTitle: string;
  emptyDescription: string;
  errorTitle?: string;
  errorDescription?: string;
  skeletonCount?: number;
  children: (data: T[]) => ReactNode;
};

const SkeletonFallback = ({ count }: { count: number }) => (
  <div>
    {Array.from({ length: count }).map((_, index) => (
      <Skeleton key={index} className="h-12 w-full border-b" />
    ))}
  </div>
);

const MessageFallback = ({
  title,
  description,
}: {
  title: string;
  description: string;
}) => (
  <div className="flex flex-col items-center justify-center gap-4 px-6 py-16 text-center">
    <ExclamationCircle className="text-ui-fg-subtle" />
    <div className="max-w-md space-y-1">
      <Text className="font-sans font-medium">{title}</Text>
      <Text className="text-ui-fg-subtle">{description}</Text>
    </div>
  </div>
);

function FilteredEmptyState({
  filterDefs,
  filterParamPrefix,
}: {
  filterDefs: FilterDef[];
  filterParamPrefix?: string;
}) {
  const [, setSearchParams] = useSearchParams();

  const clearFilters = () => {
    setSearchParams(
      (prev) => {
        const params = new URLSearchParams(prev);
        for (const def of filterDefs) {
          const key = filterParamPrefix
            ? `${filterParamPrefix}_${def.key}`
            : def.key;
          params.delete(key);
        }
        const qKey = filterParamPrefix ? `${filterParamPrefix}_q` : "q";
        const offsetKey = filterParamPrefix
          ? `${filterParamPrefix}_offset`
          : "offset";
        params.delete(qKey);
        params.set(offsetKey, "0");
        return params;
      },
      { replace: true },
    );
  };

  return (
    <div className="flex flex-col items-center justify-center gap-4 px-6 py-16 text-center">
      <ExclamationCircle className="text-ui-fg-subtle" />
      <div className="max-w-md space-y-1">
        <Text className="font-sans font-medium">
          No results match your filters
        </Text>
        <Text className="text-ui-fg-subtle">
          Try adjusting or removing your active filters.
        </Text>
      </div>
      <Button variant="secondary" size="small" onClick={clearFilters}>
        Clear filters
      </Button>
    </div>
  );
}

export function TableQueryState<T>({
  isLoading,
  isError,
  error,
  data,
  hasActiveFilters = false,
  filterDefs,
  filterParamPrefix,
  emptyTitle,
  emptyDescription,
  errorTitle = "Something went wrong",
  errorDescription = "Unable to load data right now. Please try again.",
  skeletonCount = 8,
  children,
}: TableQueryStateProps<T>) {
  if (isLoading) {
    return <SkeletonFallback count={skeletonCount} />;
  }

  if (isError) {
    console.error(error);
    return (
      <MessageFallback title={errorTitle} description={errorDescription} />
    );
  }

  const rows = Array.isArray(data) ? data : [];

  if (rows.length === 0) {
    if (hasActiveFilters && filterDefs && filterDefs.length > 0) {
      return (
        <FilteredEmptyState
          filterDefs={filterDefs}
          filterParamPrefix={filterParamPrefix}
        />
      );
    }
    if (!hasActiveFilters) {
      return (
        <MessageFallback title={emptyTitle} description={emptyDescription} />
      );
    }
  }

  return <>{children(rows)}</>;
}

import { type ColumnDef } from "@tanstack/react-table";

import { Skeleton } from "../../../components/common/skeleton";

type DataGridSkeletonProps<TData> = {
  columns: ColumnDef<TData>[];
  rows?: number;
};

export const DataGridSkeleton = <TData,>({
  columns,
  rows: rowCount = 10,
}: DataGridSkeletonProps<TData>) => {
  const rows = Array.from({ length: rowCount }, (_, i) => i);
  const colCount = columns.length;

  return (
    <div className="bg-ui-bg-subtle size-full">
      <div className="bg-ui-bg-base border-b p-4">
        <div className="bg-ui-button-neutral h-7 w-[116px] animate-pulse rounded-md" />
      </div>
      <div className="bg-ui-bg-subtle size-full overflow-auto">
        <div
          className="grid"
          style={{ gridTemplateColumns: `repeat(${colCount}, 1fr)` }}
        >
          {columns.map((_col, index) => (
            <div
              key={index}
              className="bg-ui-bg-base flex h-10 w-[200px] items-center border-b border-r px-4 py-2.5 last:border-r-0"
            >
              <Skeleton className="h-[14px] w-[164px]" />
            </div>
          ))}
        </div>
        <div>
          {rows.map((_, rowIndex) => (
            <div
              key={rowIndex}
              className="grid"
              style={{ gridTemplateColumns: `repeat(${colCount}, 1fr)` }}
            >
              {columns.map((_col, columnIndex) => (
                <div
                  key={columnIndex}
                  className="bg-ui-bg-base flex h-10 w-[200px] items-center border-b border-r px-4 py-2.5 last:border-r-0"
                >
                  <Skeleton className="h-[14px] w-[164px]" />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

import { useCallback, useMemo, useState } from "react";
import type { Column, Table } from "@tanstack/react-table";
import type { FieldValues } from "react-hook-form";

import type { DataGridMatrix } from "../models";
import type { GridColumnOption } from "../types";

export function useDataGridColumnVisibility<
  TData,
  TFieldValues extends FieldValues,
>(grid: Table<TData>, _matrix: DataGridMatrix<TData, TFieldValues>) {
  const allColumns = grid.getAllLeafColumns();
  const [visibility, setVisibility] = useState<Record<string, boolean>>({});

  const columnOptions = useMemo<GridColumnOption[]>(() => {
    return allColumns.map((column) => ({
      id: column.id,
      name: getColumnName(column),
      checked: visibility[column.id] !== false,
      disabled: Boolean(
        column.columnDef.meta &&
        "disableHiding" in column.columnDef.meta &&
        column.columnDef.meta.disableHiding,
      ),
    }));
  }, [allColumns, visibility]);

  const toggleColumn = useCallback(
    (index: number) => (next: boolean) => {
      const column = allColumns[index];
      if (!column) {
        return;
      }

      setVisibility((current) => ({
        ...current,
        [column.id]: next,
      }));
      column.toggleVisibility(next);
    },
    [allColumns],
  );

  const resetColumns = useCallback(() => {
    setVisibility({});
    allColumns.forEach((column) => column.toggleVisibility(true));
  }, [allColumns]);

  return {
    columnOptions,
    toggleColumn,
    resetColumns,
    isColumnsDisabled: false,
  };
}

function getColumnName<TData>(column: Column<TData, unknown>): string {
  const meta = column.columnDef.meta as { name?: string } | undefined;
  return meta?.name || column.id;
}

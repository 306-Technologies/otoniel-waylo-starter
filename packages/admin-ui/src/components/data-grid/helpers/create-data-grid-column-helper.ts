import {
  CellContext,
  ColumnDefTemplate,
  createColumnHelper,
  HeaderContext,
} from "@tanstack/react-table";
import type { FieldValues } from "react-hook-form";

import type { DataGridColumnType, FieldFunction } from "../types";

type DataGridHelperColumnsProps<TData, TFieldValues extends FieldValues> = {
  id: string;
  name?: string;
  header: ColumnDefTemplate<HeaderContext<TData, unknown>> | undefined;
  cell: ColumnDefTemplate<CellContext<TData, unknown>> | undefined;
  field?: FieldFunction<TData, TFieldValues>;
  type?: DataGridColumnType;
  disableHiding?: boolean;
  size?: number;
  minSize?: number;
  maxSize?: number;
};

export function createDataGridHelper<
  TData,
  TFieldValues extends FieldValues,
>() {
  const columnHelper = createColumnHelper<TData>();

  return {
    column: ({
      id,
      name,
      header,
      cell,
      disableHiding = false,
      field,
      type,
      size,
      minSize,
      maxSize,
    }: DataGridHelperColumnsProps<TData, TFieldValues>) =>
      columnHelper.display({
        id,
        header,
        cell,
        enableHiding: !disableHiding,
        size,
        minSize,
        maxSize,
        meta: {
          name: name || id,
          field,
          type,
          disableHiding,
          size,
          minSize,
          maxSize,
        },
      }),
  };
}

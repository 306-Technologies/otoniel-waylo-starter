import { CellContext } from "@tanstack/react-table";
import { useMemo } from "react";
import { FieldErrors, get } from "react-hook-form";

import { useDataGridContext } from "../context";
import type { DataGridCellContext, DataGridRowError } from "../types";

export const useDataGridCellError = <TData, TValue>({
  context,
}: {
  context: CellContext<TData, TValue>;
}) => {
  const { errors, getCellErrorMetadata, navigateToField } =
    useDataGridContext();

  const { rowIndex, columnIndex } = context as DataGridCellContext<
    TData,
    TValue
  >;

  const { accessor, field } = useMemo(() => {
    return getCellErrorMetadata({ row: rowIndex, col: columnIndex });
  }, [columnIndex, getCellErrorMetadata, rowIndex]);

  const rowErrorsObject: FieldErrors | undefined = field
    ? get(errors, field)
    : undefined;
  const rowErrors: DataGridRowError[] = [];

  if (rowErrorsObject && typeof rowErrorsObject === "object") {
    const message =
      "message" in rowErrorsObject
        ? String(rowErrorsObject.message || "Invalid value")
        : "Invalid value";
    rowErrors.push({
      message,
      to: () => {
        if (accessor) {
          navigateToField(accessor);
        }
      },
    });
  }

  return {
    field: field || "",
    accessor,
    rowErrors,
    error: field ? get(errors, field) : undefined,
    errors,
  };
};

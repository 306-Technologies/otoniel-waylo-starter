import { useMemo, useRef } from "react";
import type { CellContext } from "@tanstack/react-table";
import { type FieldPath, type FieldValues } from "react-hook-form";

import { useDataGridContext } from "../context";
import { generateCellId } from "../utils";
import type { DataGridCellContext, DataGridCellRenderProps } from "../types";

export const useDataGridCell = <TData, TValue>({
  context,
}: {
  context: CellContext<TData, TValue>;
}) => {
  const grid = useDataGridContext();
  const { rowIndex, columnIndex } = context as DataGridCellContext<
    TData,
    TValue
  >;

  const metadata = useMemo(
    () => grid.getCellMetadata({ row: rowIndex, col: columnIndex }),
    [columnIndex, grid, rowIndex],
  );

  const field = metadata.field as FieldPath<FieldValues>;
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLElement>(null);

  const renderProps: DataGridCellRenderProps = {
    container: {
      field,
      innerProps: {
        ref: containerRef,
        onMouseOver: grid.getWrapperMouseOverHandler({
          row: rowIndex,
          col: columnIndex,
        }),
        onMouseDown: undefined,
        onKeyDown: () => undefined,
        onFocus: () => undefined,
        "data-container-id": generateCellId({
          row: rowIndex,
          col: columnIndex,
        }),
      },
      overlayProps: {
        onMouseDown: () => undefined,
      },
      isAnchor:
        grid.anchor?.row === rowIndex && grid.anchor?.col === columnIndex,
      isSelected: grid.getIsCellSelected({ row: rowIndex, col: columnIndex }),
      isDragSelected: grid.getIsCellDragSelected({
        row: rowIndex,
        col: columnIndex,
      }),
      showOverlay: false,
      children: null,
    },
    input: {
      ref: inputRef,
      onBlur: () => undefined,
      onFocus: () => undefined,
      onChange: grid.getInputChangeHandler(field),
      "data-row": rowIndex,
      "data-col": columnIndex,
      "data-cell-id": metadata.id,
      "data-field": field,
    },
  };

  return {
    field,
    control: grid.control,
    renderProps,
    attributes: metadata.inputAttributes,
  };
};

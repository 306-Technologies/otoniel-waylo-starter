import { useCallback } from "react";
import type { FieldValues } from "react-hook-form";

import type { DataGridMatrix } from "../models";
import type {
  CellErrorMetadata,
  CellMetadata,
  DataGridCoordinates,
} from "../types";
import { generateCellId } from "../utils";

export const useDataGridCellMetadata = <
  TData,
  TFieldValues extends FieldValues,
>({
  matrix,
}: {
  matrix: DataGridMatrix<TData, TFieldValues>;
}) => {
  const getCellMetadata = useCallback(
    (coords: DataGridCoordinates): CellMetadata => {
      const { row, col } = coords;
      const id = generateCellId(coords);
      const field = matrix.getCellField(coords);
      const type = matrix.getCellType(coords);

      if (!field || !type) {
        throw new Error(`'field' or 'type' is null for cell ${id}`);
      }

      return {
        id,
        field,
        type,
        inputAttributes: {
          "data-row": row,
          "data-col": col,
          "data-cell-id": id,
          "data-field": field,
        },
        innerAttributes: {
          "data-container-id": id,
        },
      };
    },
    [matrix],
  );

  const getCellErrorMetadata = useCallback(
    (coords: DataGridCoordinates): CellErrorMetadata => {
      const field = matrix.getCellField(coords);
      return {
        field,
        accessor: field,
      };
    },
    [matrix],
  );

  return {
    getCellMetadata,
    getCellErrorMetadata,
  };
};

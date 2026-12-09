import type { ColumnDef, Row } from "@tanstack/react-table";
import type { FieldValues } from "react-hook-form";

import type {
  DataGridColumnType,
  DataGridCoordinates,
  Grid,
  GridCell,
  InternalColumnMeta,
} from "../types";

export class DataGridMatrix<TData, TFieldValues extends FieldValues> {
  constructor(
    private readonly rows: Row<TData>[],
    private readonly columns: ColumnDef<TData, unknown>[],
  ) {}

  getCellField(coords: DataGridCoordinates) {
    const column = this.columns[coords.col];
    const meta = column?.meta as
      | InternalColumnMeta<TData, TFieldValues>
      | undefined;
    const row = this.rows[coords.row];

    if (!column || !row) {
      return null;
    }

    const field = meta?.field?.({ row, column }) || null;

    return field;
  }

  getCellType(coords: DataGridCoordinates): DataGridColumnType | null {
    const column = this.columns[coords.col];
    const meta = column?.meta as
      | InternalColumnMeta<TData, TFieldValues>
      | undefined;

    return meta?.type || null;
  }

  getCoordinatesByField(field: string): DataGridCoordinates | null {
    for (let row = 0; row < this.rows.length; row += 1) {
      for (let col = 0; col < this.columns.length; col += 1) {
        if (this.getCellField({ row, col }) === field) {
          return { row, col };
        }
      }
    }

    return null;
  }

  getRowAccessor(row: number) {
    return this.rows[row]?.id || null;
  }

  getColumnAccessor(column: number) {
    return this.columns[column]?.id || null;
  }

  getValidMovement(row: number, col: number) {
    const nextRow = Math.min(
      Math.max(row, 0),
      Math.max(this.rows.length - 1, 0),
    );
    const nextCol = Math.min(
      Math.max(col, 0),
      Math.max(this.columns.length - 1, 0),
    );

    return { row: nextRow, col: nextCol };
  }

  getIsCellSelected(
    cell: DataGridCoordinates | null,
    start: DataGridCoordinates | null,
    end: DataGridCoordinates | null,
  ) {
    if (!cell || !start || !end) {
      return false;
    }

    const rowMin = Math.min(start.row, end.row);
    const rowMax = Math.max(start.row, end.row);
    const colMin = Math.min(start.col, end.col);
    const colMax = Math.max(start.col, end.col);

    return (
      cell.row >= rowMin &&
      cell.row <= rowMax &&
      cell.col >= colMin &&
      cell.col <= colMax
    );
  }

  toggleColumn(_col: number, _enabled: boolean) {}
  toggleRow(_row: number, _enabled: boolean) {}

  getGrid(): Grid<TFieldValues> {
    return this.rows.map((row) =>
      this.columns.map((column) => {
        const meta = column.meta as
          | InternalColumnMeta<TData, TFieldValues>
          | undefined;
        const field = meta?.field?.({ row, column }) || null;

        if (!field || !meta?.type) {
          return null;
        }

        return {
          field,
          type: meta.type,
          enabled: true,
        } satisfies GridCell<TFieldValues>;
      }),
    );
  }
}

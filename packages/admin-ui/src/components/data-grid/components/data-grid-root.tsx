import {
  Adjustments,
  AdjustmentsDone,
  ExclamationCircle,
} from "@medusajs/icons";
import { Button, DropdownMenu, clx } from "@medusajs/ui";
import {
  ColumnDef,
  Row,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { FieldValues, UseFormReturn } from "react-hook-form";

import { useCommandHistory } from "../../../hooks/use-command-history";
import { useDocumentDirection } from "../../../hooks/use-document-direction";
import { ConditionalTooltip } from "../../../components/common/conditional-tooltip";
import { DataGridContext } from "../context";
import { useDataGridCellMetadata } from "../hooks/use-data-grid-cell-metadata";
import { useDataGridColumnVisibility } from "../hooks/use-data-grid-column-visibility";
import { useDataGridErrorHighlighting } from "../hooks/use-data-grid-error-highlighting";
import { DataGridMatrix } from "../models";
import {
  DataGridCoordinates,
  GridColumnOption,
  DataGridRootProps,
} from "../types";
import { isCellMatch } from "../utils";
import { DataGridKeyboardShortcutModal } from "./data-grid-keyboard-shortcut-modal";

const ROW_HEIGHT = 40;

const getCommonPinningStyles = <TData,>(column: {
  getIsPinned: () => false | "left" | "right";
}): CSSProperties => {
  const isPinned = column.getIsPinned();

  return {
    position: isPinned ? "sticky" : "relative",
    left: isPinned === "left" ? 0 : undefined,
    right: isPinned === "right" ? 0 : undefined,
    zIndex: isPinned ? 1 : undefined,
  };
};

export const DataGridRoot = <
  TData,
  TFieldValues extends FieldValues = FieldValues,
>({
  data = [],
  columns,
  state,
  getSubRows,
  onEditingChange,
  disableInteractions,
  multiColumnSelection = false,
}: DataGridRootProps<TData, TFieldValues>) => {
  const direction = useDocumentDirection();
  const { redo, undo, execute } = useCommandHistory();
  const {
    register,
    control,
    getValues,
    setValue,
    formState: { errors },
  } = state;

  const [anchor, setAnchor] = useState<DataGridCoordinates | null>(null);
  const [rangeEnd, setRangeEnd] = useState<DataGridCoordinates | null>(null);
  const [isSelecting, setIsSelecting] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [trapActive, setTrapActive] = useState(!disableInteractions);

  const matrix = useMemo(
    () => new DataGridMatrix<TData, TFieldValues>([], columns),
    [columns],
  );

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSubRows,
    defaultColumn: {
      size: 200,
      maxSize: 400,
    },
  });

  const { getCellMetadata, getCellErrorMetadata } = useDataGridCellMetadata({
    matrix: new DataGridMatrix<TData, TFieldValues>(
      table.getRowModel().rows,
      columns,
    ),
  });

  const { columnOptions, toggleColumn, resetColumns } =
    useDataGridColumnVisibility(table, matrix as never);
  const { isHighlighted, toggleErrorHighlighting } =
    useDataGridErrorHighlighting();

  useEffect(() => {
    onEditingChange?.(isEditing);
  }, [isEditing, onEditingChange]);

  const visibleRows = table.getRowModel().rows;
  const visibleColumns = table.getVisibleLeafColumns();

  const values = {
    anchor,
    trapActive,
    setTrapActive,
    errors,
    getIsCellSelected: (coords: DataGridCoordinates) =>
      isCellMatch(coords, anchor),
    getIsCellDragSelected: () => false,
    setIsEditing,
    setIsSelecting,
    setRangeEnd,
    setSingleRange: setAnchor,
    register,
    control,
    getInputChangeHandler: (field: string) => (next: unknown) =>
      setValue(field as never, next as never, {
        shouldDirty: true,
        shouldTouch: true,
      }),
    getWrapperFocusHandler: (coords: DataGridCoordinates) => () =>
      setAnchor(coords),
    getWrapperMouseOverHandler: () => undefined,
    getCellMetadata,
    getCellErrorMetadata,
    navigateToField: (field: string) => {
      void field;
    },
  };

  const errorCount = Object.keys(errors).length;

  return (
    <DataGridContext.Provider value={values as never}>
      <div className="bg-ui-bg-subtle flex size-full flex-col">
        <div className="bg-ui-bg-base flex items-center justify-between border-b p-4">
          <div className="flex items-center gap-x-2">
            <DropdownMenu dir={direction}>
              <DropdownMenu.Trigger asChild>
                <Button size="small" variant="secondary">
                  {columnOptions.some((column) => !column.checked) ? (
                    <AdjustmentsDone />
                  ) : (
                    <Adjustments />
                  )}
                  <span>Columns</span>
                </Button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Content>
                <div className="max-h-60 overflow-y-auto">
                  {columnOptions.map((column, index) => (
                    <DropdownMenu.Item
                      key={column.id}
                      onSelect={(event) => {
                        event.preventDefault();
                        toggleColumn(index)(!column.checked);
                      }}
                    >
                      {column.checked ? "✓ " : ""}
                      {column.name}
                    </DropdownMenu.Item>
                  ))}
                </div>
              </DropdownMenu.Content>
            </DropdownMenu>
            <Button
              size="small"
              variant="transparent"
              type="button"
              onClick={resetColumns}
              className="text-ui-fg-muted hover:text-ui-fg-subtle"
            >
              Reset to Default
            </Button>
          </div>
          <div className="flex items-center gap-x-2">
            {errorCount > 0 ? (
              <Button
                size="small"
                variant="secondary"
                type="button"
                onClick={toggleErrorHighlighting}
                className={clx({
                  "bg-ui-button-neutral-pressed": isHighlighted,
                })}
              >
                <ExclamationCircle className="text-ui-fg-subtle" />
                <span>{`There are ${errorCount} errors`}</span>
              </Button>
            ) : null}
            <DataGridKeyboardShortcutModal
              open={false}
              onOpenChange={() => undefined}
            />
          </div>
        </div>
        <div className="size-full overflow-auto">
          <div className="min-w-full" role="grid">
            <div role="rowgroup" className="sticky top-0 z-[1] grid">
              <div role="row" className="flex h-10 w-full">
                {visibleColumns.map((column) => (
                  <div
                    role="columnheader"
                    key={column.id}
                    style={{
                      width: column.getSize(),
                      ...getCommonPinningStyles(column),
                    }}
                    className="bg-ui-bg-base txt-compact-small-plus flex items-center border-b border-r px-4 py-2.5"
                  >
                    {flexRender(column.columnDef.header, {
                      column,
                      table,
                    } as never)}
                  </div>
                ))}
              </div>
            </div>
            <div role="rowgroup" className="relative grid">
              {visibleRows.map((row, rowIndex) => {
                const visibleCells = row.getVisibleCells();

                return (
                  <div
                    key={row.id}
                    role="row"
                    aria-rowindex={rowIndex + 1}
                    className="flex h-10 w-full"
                  >
                    {visibleCells.map((cell, columnIndex) => {
                      const context = {
                        ...cell.getContext(),
                        rowIndex,
                        columnIndex,
                      };

                      return (
                        <div
                          key={cell.id}
                          role="gridcell"
                          aria-rowindex={rowIndex + 1}
                          aria-colindex={columnIndex + 1}
                          style={{
                            width: cell.column.getSize(),
                            ...getCommonPinningStyles(cell.column),
                          }}
                          className={clx(
                            "relative flex items-center border-b border-r p-0 outline-none",
                          )}
                          tabIndex={-1}
                        >
                          <div className="relative h-full w-full">
                            {flexRender(
                              cell.column.columnDef.cell,
                              context as never,
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </DataGridContext.Provider>
  );
};

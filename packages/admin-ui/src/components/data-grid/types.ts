import type {
  CellContext,
  ColumnDef,
  ColumnMeta,
  Row,
  VisibilityState,
} from "@tanstack/react-table";
import type {
  FocusEvent,
  KeyboardEvent,
  MouseEvent,
  PropsWithChildren,
  ReactNode,
  RefObject,
} from "react";
import type {
  Control,
  FieldErrors,
  FieldPath,
  FieldValues,
  Path,
  PathValue,
  UseFormRegister,
  UseFormReturn,
} from "react-hook-form";

export type DataGridColumnType =
  | "text"
  | "number"
  | "boolean"
  | "togglable-number";

export type DataGridCoordinates = {
  row: number;
  col: number;
};

export interface DataGridCellProps<TData = unknown, TValue = unknown> {
  context: CellContext<TData, TValue>;
}

export interface DataGridCellContext<
  TData = unknown,
  TValue = unknown,
> extends CellContext<TData, TValue> {
  columnIndex: number;
  rowIndex: number;
}

export type DataGridRowError = {
  message: string;
  to: () => void;
};

export type DataGridErrorRenderProps<TFieldValues extends FieldValues> = {
  errors: FieldErrors<TFieldValues>;
  rowErrors: DataGridRowError[];
};

type InputAttributes = {
  "data-row": number;
  "data-col": number;
  "data-cell-id": string;
  "data-field": string;
};

export interface InputProps extends InputAttributes {
  ref: RefObject<HTMLElement | null>;
  onBlur: () => void;
  onFocus: () => void;
  onChange: (next: unknown, prev: unknown) => void;
}

type InnerAttributes = {
  "data-container-id": string;
};

interface InnerProps extends InnerAttributes {
  ref: RefObject<HTMLDivElement | null>;
  onMouseOver: ((e: MouseEvent<HTMLElement>) => void) | undefined;
  onMouseDown: ((e: MouseEvent<HTMLElement>) => void) | undefined;
  onKeyDown: (e: KeyboardEvent<HTMLDivElement>) => void;
  onFocus: (e: FocusEvent<HTMLElement>) => void;
}

interface OverlayProps {
  onMouseDown: (e: MouseEvent<HTMLElement>) => void;
}

export interface DataGridCellContainerProps extends PropsWithChildren<{}> {
  field: string;
  innerProps: InnerProps;
  overlayProps: OverlayProps;
  isAnchor: boolean;
  isSelected: boolean;
  isDragSelected: boolean;
  placeholder?: ReactNode;
  showOverlay: boolean;
  outerComponent?: ReactNode;
}

export interface DataGridCellRenderProps {
  container: DataGridCellContainerProps;
  input: InputProps;
}

export type DataGridCellSnapshot<
  TFieldValues extends FieldValues = FieldValues,
> = {
  field: string;
  value: PathValue<TFieldValues, Path<TFieldValues>>;
};

export type FieldContext<TData> = {
  row: Row<TData>;
  column: ColumnDef<TData, unknown>;
};

export type FieldFunction<TData, TFieldValues extends FieldValues> = (
  context: FieldContext<TData>,
) => FieldPath<TFieldValues> | null;

export type InternalColumnMeta<TData, TFieldValues extends FieldValues> = {
  name: string;
  field?: FieldFunction<TData, TFieldValues>;
  type?: DataGridColumnType;
  disableHiding?: boolean;
  size?: number;
  minSize?: number;
  maxSize?: number;
};

export type GridCell<TFieldValues extends FieldValues> = {
  field: FieldPath<TFieldValues>;
  type: DataGridColumnType;
  enabled: boolean;
};

export type Grid<TFieldValues extends FieldValues> =
  (GridCell<TFieldValues> | null)[][];

export type CellMetadata = {
  id: string;
  field: string;
  type: DataGridColumnType;
  inputAttributes: InputAttributes;
  innerAttributes: InnerAttributes;
};

export type CellErrorMetadata = {
  field: string | null;
  accessor: string | null;
};

export type VisibilitySnapshot = {
  rows: VisibilityState;
  columns: VisibilityState;
};

export type GridColumnOption = {
  id: string;
  name: string;
  checked: boolean;
  disabled: boolean;
};

export type DataGridToggleableNumber = {
  quantity: number | string;
  checked: boolean;
  disabledToggle: boolean;
};

export type DataGridContextType<TFieldValues extends FieldValues> = {
  anchor: DataGridCoordinates | null;
  trapActive: boolean;
  setTrapActive: (value: boolean) => void;
  errors: FieldErrors<TFieldValues>;
  getIsCellSelected: (coords: DataGridCoordinates) => boolean;
  getIsCellDragSelected: (coords: DataGridCoordinates) => boolean;
  setIsEditing: (value: boolean) => void;
  setIsSelecting: (value: boolean) => void;
  setRangeEnd: (coords: DataGridCoordinates | null) => void;
  setSingleRange: (coords: DataGridCoordinates | null) => void;
  register: UseFormRegister<TFieldValues>;
  control: Control<TFieldValues>;
  getInputChangeHandler: (
    field: FieldPath<TFieldValues>,
  ) => (next: unknown, prev: unknown) => void;
  getWrapperFocusHandler: (
    coordinates: DataGridCoordinates,
  ) => (e: FocusEvent<HTMLElement>) => void;
  getWrapperMouseOverHandler: (
    coordinates: DataGridCoordinates,
  ) => ((e: MouseEvent<HTMLElement>) => void) | undefined;
  getCellMetadata: (coords: DataGridCoordinates) => CellMetadata;
  getCellErrorMetadata: (coords: DataGridCoordinates) => CellErrorMetadata;
  navigateToField: (field: string) => void;
};

export type DataGridRootProps<
  TData,
  TFieldValues extends FieldValues = FieldValues,
> = {
  data?: TData[];
  columns: ColumnDef<TData>[];
  state: UseFormReturn<TFieldValues>;
  getSubRows?: (row: TData) => TData[] | undefined;
  onEditingChange?: (isEditing: boolean) => void;
  disableInteractions?: boolean;
  multiColumnSelection?: boolean;
};

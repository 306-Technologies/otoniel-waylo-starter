import { type FieldValues } from "react-hook-form";

import {
  DataGridBooleanCell,
  DataGridCurrencyCell,
  DataGridNumberCell,
  DataGridReadOnlyCell,
  DataGridRoot,
  DataGridSkeleton,
  DataGridTextCell,
} from "./components";
import type { DataGridRootProps } from "./types";

interface DataGridProps<
  TData,
  TFieldValues extends FieldValues = FieldValues,
> extends DataGridRootProps<TData, TFieldValues> {
  isLoading?: boolean;
}

const _DataGrid = <TData, TFieldValues extends FieldValues = FieldValues>({
  isLoading,
  ...props
}: DataGridProps<TData, TFieldValues>) => {
  return isLoading ? (
    <DataGridSkeleton
      columns={props.columns}
      rows={
        props.data?.length && props.data.length > 0 ? props.data.length : 10
      }
    />
  ) : (
    <DataGridRoot {...props} />
  );
};

export const DataGrid: typeof _DataGrid & {
  BooleanCell: typeof DataGridBooleanCell;
  TextCell: typeof DataGridTextCell;
  NumberCell: typeof DataGridNumberCell;
  CurrencyCell: typeof DataGridCurrencyCell;
  ReadonlyCell: typeof DataGridReadOnlyCell;
} = Object.assign(_DataGrid, {
  BooleanCell: DataGridBooleanCell,
  TextCell: DataGridTextCell,
  NumberCell: DataGridNumberCell,
  CurrencyCell: DataGridCurrencyCell,
  ReadonlyCell: DataGridReadOnlyCell,
});

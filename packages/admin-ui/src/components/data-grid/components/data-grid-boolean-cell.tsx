import {
  Controller,
  type ControllerRenderProps,
  type FieldValues,
} from "react-hook-form";

import { useDataGridCell } from "../hooks/use-data-grid-cell";
import { useDataGridCellError } from "../hooks/use-data-grid-cell-error";
import type { DataGridCellProps, InputProps } from "../types";
import { DataGridCellContainer } from "./data-grid-cell-container";

export const DataGridBooleanCell = <TData, TValue = unknown>({
  context,
  disabled,
}: DataGridCellProps<TData, TValue> & { disabled?: boolean }) => {
  const { field, control, renderProps } = useDataGridCell({ context });
  const errorProps = useDataGridCellError({ context });
  const { container, input } = renderProps;

  return (
    <Controller
      control={control}
      name={field as never}
      render={({ field }) => (
        <DataGridCellContainer {...container} {...errorProps}>
          <Inner field={field} inputProps={input} disabled={disabled} />
        </DataGridCellContainer>
      )}
    />
  );
};

const Inner = ({
  field,
  inputProps,
  disabled,
}: {
  field: ControllerRenderProps<FieldValues, string>;
  inputProps: InputProps;
  disabled?: boolean;
}) => {
  return (
    <input
      ref={field.ref}
      type="checkbox"
      checked={Boolean(field.value)}
      disabled={disabled}
      data-field={inputProps["data-field"]}
      data-cell-id={inputProps["data-cell-id"]}
      data-row={inputProps["data-row"]}
      data-col={inputProps["data-col"]}
      onChange={(event) => field.onChange(event.target.checked)}
    />
  );
};

import { Controller } from "react-hook-form";

import { useDataGridCell } from "../hooks/use-data-grid-cell";
import { useDataGridCellError } from "../hooks/use-data-grid-cell-error";
import type { DataGridCellProps } from "../types";
import { DataGridCellContainer } from "./data-grid-cell-container";

interface DataGridSelectCellProps<
  TData,
  TValue = unknown,
> extends DataGridCellProps<TData, TValue> {
  options: { label: string; value: string }[];
}

export const DataGridSelectCell = <TData, TValue = unknown>({
  context,
  options,
}: DataGridSelectCellProps<TData, TValue>) => {
  const { field, control, renderProps } = useDataGridCell({ context });
  const errorProps = useDataGridCellError({ context });
  const { container } = renderProps;

  return (
    <Controller
      control={control}
      name={field as never}
      render={({ field }) => (
        <DataGridCellContainer {...container} {...errorProps}>
          <select
            {...field}
            className="txt-compact-small bg-transparent outline-none w-full border-0 p-0 shadow-none focus:shadow-none"
          >
            <option value="" />
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </DataGridCellContainer>
      )}
    />
  );
};

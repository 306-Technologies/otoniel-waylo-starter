import { Controller } from "react-hook-form";

import { useDataGridCell } from "../hooks/use-data-grid-cell";
import { useDataGridCellError } from "../hooks/use-data-grid-cell-error";
import type { DataGridCellProps } from "../types";
import { DataGridCellContainer } from "./data-grid-cell-container";

export const DataGridToggleableNumberCell = <TData, TValue = unknown>({
  context,
}: DataGridCellProps<TData, TValue>) => {
  const { field, control, renderProps } = useDataGridCell({ context });
  const errorProps = useDataGridCellError({ context });
  const { container } = renderProps;

  return (
    <Controller
      control={control}
      name={field as never}
      render={({ field }) => {
        const value = field.value as
          | {
              quantity?: number | string;
              checked?: boolean;
              disabledToggle?: boolean;
            }
          | null
          | undefined;

        return (
          <DataGridCellContainer {...container} {...errorProps}>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={Boolean(value?.checked)}
                onChange={(event) =>
                  field.onChange({
                    ...value,
                    checked: event.target.checked,
                  })
                }
              />
              <input
                type="number"
                value={value?.quantity ?? ""}
                className="txt-compact-small bg-transparent outline-none w-full border-0 p-0 shadow-none focus:shadow-none"
                onChange={(event) =>
                  field.onChange({
                    ...value,
                    quantity: event.target.value,
                  })
                }
              />
            </div>
          </DataGridCellContainer>
        );
      }}
    />
  );
};

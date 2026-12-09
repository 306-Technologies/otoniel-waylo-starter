import { clx } from "@medusajs/ui";
import { useEffect, useState } from "react";
import {
  Controller,
  type ControllerRenderProps,
  type FieldValues,
} from "react-hook-form";

import { useCombinedRefs } from "../../../hooks/use-combined-refs";
import { useDataGridCell } from "../hooks/use-data-grid-cell";
import { useDataGridCellError } from "../hooks/use-data-grid-cell-error";
import type { DataGridCellProps, InputProps } from "../types";
import { DataGridCellContainer } from "./data-grid-cell-container";

export const DataGridTextCell = <TData, TValue = unknown>({
  context,
}: DataGridCellProps<TData, TValue>) => {
  const { field, control, renderProps } = useDataGridCell({ context });
  const errorProps = useDataGridCellError({ context });

  const { container, input } = renderProps;

  return (
    <Controller
      control={control}
      name={field as never}
      render={({ field }) => (
        <DataGridCellContainer {...container} {...errorProps}>
          <Inner field={field} inputProps={input} />
        </DataGridCellContainer>
      )}
    />
  );
};

const Inner = ({
  field,
  inputProps,
}: {
  field: ControllerRenderProps<FieldValues, string>;
  inputProps: InputProps;
}) => {
  const [value, setValue] = useState(String(field.value ?? ""));
  const refs = useCombinedRefs(field.ref, inputProps.ref as never);

  useEffect(() => {
    setValue(String(field.value ?? ""));
  }, [field.value]);

  return (
    <input
      {...field}
      ref={refs}
      data-field={inputProps["data-field"]}
      data-cell-id={inputProps["data-cell-id"]}
      data-row={inputProps["data-row"]}
      data-col={inputProps["data-col"]}
      className={clx(
        "txt-compact-small bg-transparent outline-none",
        "w-full border-0 p-0 shadow-none focus:shadow-none",
      )}
      value={value}
      onChange={(event) => {
        setValue(event.target.value);
        field.onChange(event);
      }}
    />
  );
};

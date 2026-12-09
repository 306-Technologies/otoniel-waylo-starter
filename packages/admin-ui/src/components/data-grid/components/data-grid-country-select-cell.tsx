import { Controller } from "react-hook-form";

import { useDataGridCell } from "../hooks/use-data-grid-cell";
import { useDataGridCellError } from "../hooks/use-data-grid-cell-error";
import type { DataGridCellProps } from "../types";
import { DataGridCellContainer } from "./data-grid-cell-container";

const countries = [
  { iso_2: "US", display_name: "United States" },
  { iso_2: "CA", display_name: "Canada" },
  { iso_2: "GB", display_name: "United Kingdom" },
];

export const DataGridCountrySelectCell = <TData, TValue = unknown>({
  context,
}: DataGridCellProps<TData, TValue>) => {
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
            {countries.map((country) => (
              <option key={country.iso_2} value={country.iso_2}>
                {country.display_name}
              </option>
            ))}
          </select>
        </DataGridCellContainer>
      )}
    />
  );
};

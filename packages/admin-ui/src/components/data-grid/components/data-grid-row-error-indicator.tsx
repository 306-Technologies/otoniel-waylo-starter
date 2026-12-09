import { Button } from "@medusajs/ui";

import type { DataGridRowError } from "../types";

type DataGridRowErrorIndicatorProps = {
  rowErrors: DataGridRowError[];
};

export const DataGridRowErrorIndicator = ({
  rowErrors,
}: DataGridRowErrorIndicatorProps) => {
  if (rowErrors.length === 0) {
    return null;
  }

  return (
    <div className="ml-2 flex shrink-0 flex-col gap-1">
      {rowErrors.map((error, index) => (
        <div
          key={`${index}-${error.message}`}
          className="text-ui-fg-error text-xs"
        >
          <div>{error.message}</div>
          <Button
            size="small"
            variant="transparent"
            type="button"
            onClick={error.to}
          >
            Fix Error
          </Button>
        </div>
      ))}
    </div>
  );
};

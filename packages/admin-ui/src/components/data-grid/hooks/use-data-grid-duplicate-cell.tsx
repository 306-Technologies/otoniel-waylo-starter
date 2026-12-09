import { useWatch } from "react-hook-form";

import { useDataGridContext } from "../context";

export const useDataGridDuplicateCell = ({
  duplicateOf,
}: {
  duplicateOf: string;
}) => {
  const { control } = useDataGridContext();
  const watchedValue = useWatch({ control, name: duplicateOf });

  return { watchedValue };
};

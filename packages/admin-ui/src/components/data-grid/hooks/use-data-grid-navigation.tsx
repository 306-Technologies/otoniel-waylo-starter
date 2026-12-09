import { useCallback } from "react";

import { useDataGridContext } from "../context";

export const useDataGridNavigation = () => {
  const { navigateToField } = useDataGridContext();

  const navigate = useCallback(
    (field: string) => {
      navigateToField(field);
    },
    [navigateToField],
  );

  return { navigateToField: navigate };
};

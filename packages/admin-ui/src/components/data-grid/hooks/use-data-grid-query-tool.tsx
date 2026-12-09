import { useMemo } from "react";

import { DataGridQueryTool } from "../models";

export const useDataGridQueryTool = () => {
  return useMemo(() => new DataGridQueryTool(), []);
};

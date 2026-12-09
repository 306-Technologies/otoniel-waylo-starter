import { createContext } from "react";

import type { FieldValues } from "react-hook-form";

import type { DataGridContextType } from "../types";

export const DataGridContext =
  createContext<DataGridContextType<FieldValues> | null>(null);

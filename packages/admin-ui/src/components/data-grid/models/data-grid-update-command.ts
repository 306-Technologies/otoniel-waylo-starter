import type { DataGridCoordinates } from "../types";

export type DataGridUpdateCommand<TValue> = {
  coordinates: DataGridCoordinates;
  previousValue: TValue;
  nextValue: TValue;
};

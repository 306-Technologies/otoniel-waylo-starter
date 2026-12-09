import { useCallback } from "react";
import type { FieldValues, Path, UseFormReturn } from "react-hook-form";

interface DataGridCellSnapshot<TFieldValues extends FieldValues> {
  createSnapshot: <TName extends Path<TFieldValues>>(
    field: TName,
  ) => { field: TName; value: TFieldValues[TName] };
  restoreSnapshot: <TName extends Path<TFieldValues>>(snapshot: {
    field: TName;
    value: TFieldValues[TName];
  }) => void;
}

export const useDataGridCellSnapshot = <TFieldValues extends FieldValues>({
  state,
}: {
  state: UseFormReturn<TFieldValues>;
}): DataGridCellSnapshot<TFieldValues> => {
  const createSnapshot = useCallback(
    <TName extends Path<TFieldValues>>(field: TName) => {
      return {
        field,
        value: state.getValues(field),
      };
    },
    [state],
  );

  const restoreSnapshot = useCallback(
    <TName extends Path<TFieldValues>>(snapshot: {
      field: TName;
      value: TFieldValues[TName];
    }) => {
      state.setValue(snapshot.field, snapshot.value as never);
    },
    [state],
  );

  return {
    createSnapshot,
    restoreSnapshot,
  };
};

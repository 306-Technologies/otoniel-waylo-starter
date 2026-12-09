export const useDataGridKeydownEvent = <TData, TFieldValues>({}: {
  matrix: unknown;
  anchor: unknown;
  rangeEnd: unknown;
  isEditing: boolean;
  isSelecting: boolean;
  setAnchor: (value: unknown) => void;
  setRangeEnd: (value: unknown) => void;
  setIsEditing: (value: boolean) => void;
  setIsSelecting: (value: boolean) => void;
  onDragToFillStart?: () => void;
}) => {
  return {
    handleKeyDown: () => undefined,
  };
};

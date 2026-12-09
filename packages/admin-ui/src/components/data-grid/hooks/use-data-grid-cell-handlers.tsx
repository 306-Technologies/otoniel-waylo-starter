export const useDataGridCellHandlers = <TData, TFieldValues>({}: {
  matrix: unknown;
  anchor: unknown;
  rangeEnd: unknown;
  setRangeEnd: (value: unknown) => void;
  isDragging: boolean;
  setIsDragging: (value: boolean) => void;
  isSelecting: boolean;
  setIsSelecting: (value: boolean) => void;
  setSingleRange: (value: unknown) => void;
  dragEnd: unknown;
  setDragEnd: (value: unknown) => void;
  setValue: (name: unknown, value: unknown) => void;
  execute: (command: unknown) => void;
  multiColumnSelection: boolean;
}) => {
  return {
    getWrapperFocusHandler: () => () => undefined,
    getInputChangeHandler: () => () => undefined,
    getOverlayMouseDownHandler: () => () => undefined,
    getWrapperMouseOverHandler: () => undefined,
    getIsCellDragSelected: () => false,
    getIsCellSelected: () => false,
    onDragToFillStart: () => undefined,
  };
};

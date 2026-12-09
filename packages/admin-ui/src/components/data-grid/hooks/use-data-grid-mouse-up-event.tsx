export const useDataGridMouseUpEvent = <TData, TFieldValues>({}: {
  matrix: unknown;
  isDragging: boolean;
  setIsDragging: (value: boolean) => void;
  setRangeEnd: (value: unknown) => void;
}) => {
  return {
    handleMouseUp: () => undefined,
  };
};

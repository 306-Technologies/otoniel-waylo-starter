export const useDataGridClipboardEvents = <TData, TFieldValues>({}: {
  matrix: unknown;
  isEditing: boolean;
  anchor: unknown;
  rangeEnd: unknown;
  getSelectionValues: () => unknown;
  setSelectionValues: (value: unknown) => void;
  execute: (command: unknown) => void;
}) => {
  return {
    handleCopyEvent: () => undefined,
    handlePasteEvent: () => undefined,
  };
};

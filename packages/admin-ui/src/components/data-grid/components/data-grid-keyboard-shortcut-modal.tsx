type DataGridKeyboardShortcutModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export const DataGridKeyboardShortcutModal = ({
  open,
}: DataGridKeyboardShortcutModalProps) => {
  if (!open) {
    return null;
  }

  return null;
};

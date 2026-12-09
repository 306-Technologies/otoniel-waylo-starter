import { type PropsWithChildren, useMemo, useState } from "react";

import { StackedModalContext } from "./stacked-modal-context";

type StackedModalProviderProps = PropsWithChildren<{
  onOpenChange: (open: boolean) => void;
}>;

export const StackedModalProvider = ({
  onOpenChange,
  children,
}: StackedModalProviderProps) => {
  const [openState, setOpenState] = useState<Record<string, boolean>>({});

  const value = useMemo(
    () => ({
      getIsOpen: (id: string) => Boolean(openState[id]),
      setIsOpen: (id: string, open: boolean) => {
        setOpenState((current) => ({ ...current, [id]: open }));
        onOpenChange(open);
      },
      register: (id: string) => {
        setOpenState((current) =>
          Object.prototype.hasOwnProperty.call(current, id)
            ? current
            : { ...current, [id]: false },
        );
      },
      unregister: (id: string) => {
        setOpenState((current) => {
          const next = { ...current };
          delete next[id];
          return next;
        });
      },
    }),
    [onOpenChange, openState],
  );

  return (
    <StackedModalContext.Provider value={value}>
      {children}
    </StackedModalContext.Provider>
  );
};

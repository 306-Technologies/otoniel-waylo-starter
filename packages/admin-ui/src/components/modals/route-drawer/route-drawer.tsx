import { Drawer, clx } from "@medusajs/ui";
import { type PropsWithChildren, useEffect, useState } from "react";
import { Path, useNavigate } from "react-router-dom";

import { useStateAwareTo } from "../hooks/use-state-aware-to";
import { RouteModalForm } from "../route-modal-form";
import { RouteModalProvider } from "../route-modal-provider/route-provider";
import { StackedModalProvider } from "../stacked-modal-provider";

type RouteDrawerProps = PropsWithChildren<{
  prev?: string | Partial<Path>;
}>;

const Root = ({ prev = "..", children }: RouteDrawerProps) => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [stackedModalOpen, onStackedModalOpen] = useState(false);

  const to = useStateAwareTo(prev);

  useEffect(() => {
    setOpen(true);

    return () => {
      setOpen(false);
      onStackedModalOpen(false);
    };
  }, []);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      document.body.style.pointerEvents = "auto";
      navigate(to, { replace: true });
      return;
    }

    setOpen(nextOpen);
  };

  return (
    <Drawer open={open} onOpenChange={handleOpenChange}>
      <RouteModalProvider prev={to}>
        <StackedModalProvider onOpenChange={onStackedModalOpen}>
          <Drawer.Content
            aria-describedby={undefined}
            className={clx({
              "!bg-ui-bg-disabled !inset-y-5 !right-5": stackedModalOpen,
            })}
          >
            {children}
          </Drawer.Content>
        </StackedModalProvider>
      </RouteModalProvider>
    </Drawer>
  );
};

const Header: typeof Drawer.Header = Drawer.Header;
const Title: typeof Drawer.Title = Drawer.Title;
const Description: typeof Drawer.Description = Drawer.Description;
const Body: typeof Drawer.Body = Drawer.Body;
const Footer: typeof Drawer.Footer = Drawer.Footer;
const Close: typeof Drawer.Close = Drawer.Close;
const Form: typeof RouteModalForm = RouteModalForm;

export const RouteDrawer: typeof Root & {
  Header: typeof Header;
  Title: typeof Title;
  Body: typeof Body;
  Description: typeof Description;
  Footer: typeof Footer;
  Close: typeof Close;
  Form: typeof Form;
} = Object.assign(Root, {
  Header,
  Title,
  Body,
  Description,
  Footer,
  Close,
  Form,
});

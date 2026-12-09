import { FocusModal, clx } from "@medusajs/ui";
import { type PropsWithChildren, useEffect, useState } from "react";
import { Path, useNavigate } from "react-router-dom";

import { useStateAwareTo } from "../hooks/use-state-aware-to";
import { RouteModalForm } from "../route-modal-form";
import { useRouteModal } from "../route-modal-provider";
import { RouteModalProvider } from "../route-modal-provider/route-provider";
import { StackedModalProvider } from "../stacked-modal-provider";

type RouteFocusModalProps = PropsWithChildren<{
  prev?: string | Partial<Path> | number;
}>;

const Root = ({ prev = "..", children }: RouteFocusModalProps) => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [stackedModalOpen, onStackedModalOpen] = useState(false);

  const to: string | Partial<Path> | number =
    typeof prev === "number" ? prev : useStateAwareTo(prev);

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
      if (typeof to === "number") {
        navigate(to);
      } else {
        navigate(to, { replace: true });
      }
      return;
    }

    setOpen(nextOpen);
  };

  return (
    <FocusModal open={open} onOpenChange={handleOpenChange}>
      <RouteModalProvider prev={to}>
        <StackedModalProvider onOpenChange={onStackedModalOpen}>
          <Content stackedModalOpen={stackedModalOpen}>{children}</Content>
        </StackedModalProvider>
      </RouteModalProvider>
    </FocusModal>
  );
};

type ContentProps = PropsWithChildren<{
  stackedModalOpen: boolean;
}>;

const Content = ({ stackedModalOpen, children }: ContentProps) => {
  const { __internal } = useRouteModal();

  const shouldPreventClose = !__internal.closeOnEscape;

  return (
    <FocusModal.Content
      onEscapeKeyDown={
        shouldPreventClose
          ? (event) => {
              event.preventDefault();
            }
          : undefined
      }
      className={clx({
        "!bg-ui-bg-disabled !inset-x-5 !inset-y-3": stackedModalOpen,
      })}
    >
      {children}
    </FocusModal.Content>
  );
};

const Header: typeof FocusModal.Header = FocusModal.Header;
const Title: typeof FocusModal.Title = FocusModal.Title;
const Description: typeof FocusModal.Description = FocusModal.Description;
const Footer: typeof FocusModal.Footer = FocusModal.Footer;
const Body: typeof FocusModal.Body = FocusModal.Body;
const Close: typeof FocusModal.Close = FocusModal.Close;
const Form: typeof RouteModalForm = RouteModalForm;

export const RouteFocusModal: typeof Root & {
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

import { FocusModal, clx } from "@medusajs/ui";
import {
  type ComponentPropsWithoutRef,
  type ForwardRefExoticComponent,
  type PropsWithChildren,
  type PropsWithoutRef,
  type RefAttributes,
  forwardRef,
  useEffect,
} from "react";

import { useStackedModal } from "../stacked-modal-provider";

type StackedFocusModalProps = PropsWithChildren<{
  id: string;
  onOpenChangeCallback?: (open: boolean) => void;
}>;

export const Root = ({
  id,
  onOpenChangeCallback,
  children,
}: StackedFocusModalProps) => {
  const { register, unregister, getIsOpen, setIsOpen } = useStackedModal();

  useEffect(() => {
    register(id);

    return () => unregister(id);
  }, []);

  const handleOpenChange = (open: boolean) => {
    setIsOpen(id, open);
    onOpenChangeCallback?.(open);
  };

  return (
    <FocusModal open={getIsOpen(id)} onOpenChange={handleOpenChange}>
      {children}
    </FocusModal>
  );
};

const Close: typeof FocusModal.Close = FocusModal.Close;
Close.displayName = "StackedFocusModal.Close";

const Header: typeof FocusModal.Header = FocusModal.Header;
Header.displayName = "StackedFocusModal.Header";

const Body: typeof FocusModal.Body = FocusModal.Body;
Body.displayName = "StackedFocusModal.Body";

const Trigger: typeof FocusModal.Trigger = FocusModal.Trigger;
Trigger.displayName = "StackedFocusModal.Trigger";

const Footer: typeof FocusModal.Footer = FocusModal.Footer;
Footer.displayName = "StackedFocusModal.Footer";

const Title: typeof FocusModal.Title = FocusModal.Title;
Title.displayName = "StackedFocusModal.Title";

const Description: typeof FocusModal.Description = FocusModal.Description;
Description.displayName = "StackedFocusModal.Description";

const Content: ForwardRefExoticComponent<
  PropsWithoutRef<ComponentPropsWithoutRef<typeof FocusModal.Content>> &
    RefAttributes<HTMLDivElement>
> = forwardRef<
  HTMLDivElement,
  ComponentPropsWithoutRef<typeof FocusModal.Content>
>(({ className, ...props }, ref) => {
  return (
    <FocusModal.Content
      ref={ref}
      className={clx("!top-6", className)}
      overlayProps={{
        className: "bg-transparent",
      }}
      {...props}
    />
  );
});
Content.displayName = "StackedFocusModal.Content";

export const StackedFocusModal: typeof Root & {
  Close: typeof Close;
  Header: typeof Header;
  Body: typeof Body;
  Content: typeof Content;
  Trigger: typeof Trigger;
  Footer: typeof Footer;
  Description: typeof Description;
  Title: typeof Title;
} = Object.assign(Root, {
  Close,
  Header,
  Body,
  Content,
  Trigger,
  Footer,
  Description,
  Title,
});

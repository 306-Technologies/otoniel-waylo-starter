import { Drawer, clx } from "@medusajs/ui";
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

type StackedDrawerProps = PropsWithChildren<{
  id: string;
  onOpenChangeCallback?: (open: boolean) => void;
}>;

export const Root = ({
  id,
  onOpenChangeCallback,
  children,
}: StackedDrawerProps) => {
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
    <Drawer open={getIsOpen(id)} onOpenChange={handleOpenChange}>
      {children}
    </Drawer>
  );
};

const Close: typeof Drawer.Close = Drawer.Close;
Close.displayName = "StackedDrawer.Close";

const Header: typeof Drawer.Header = Drawer.Header;
Header.displayName = "StackedDrawer.Header";

const Body: typeof Drawer.Body = Drawer.Body;
Body.displayName = "StackedDrawer.Body";

const Trigger: typeof Drawer.Trigger = Drawer.Trigger;
Trigger.displayName = "StackedDrawer.Trigger";

const Footer: typeof Drawer.Footer = Drawer.Footer;
Footer.displayName = "StackedDrawer.Footer";

const Title: typeof Drawer.Title = Drawer.Title;
Title.displayName = "StackedDrawer.Title";

const Description: typeof Drawer.Description = Drawer.Description;
Description.displayName = "StackedDrawer.Description";

const Content: ForwardRefExoticComponent<
  PropsWithoutRef<ComponentPropsWithoutRef<typeof Drawer.Content>> &
    RefAttributes<HTMLDivElement>
> = forwardRef<
  HTMLDivElement,
  ComponentPropsWithoutRef<typeof Drawer.Content>
>(({ className, ...props }, ref) => {
  return (
    <Drawer.Content
      ref={ref}
      className={clx("!top-6", className)}
      overlayProps={{
        className: "bg-transparent",
      }}
      {...props}
    />
  );
});
Content.displayName = "StackedDrawer.Content";

export const StackedDrawer: typeof Root & {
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

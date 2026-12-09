import { DropdownMenu, IconButton, clx, Tooltip } from "@medusajs/ui";
import { EllipsisHorizontal } from "@medusajs/icons";
import { type MouseEvent, type PropsWithChildren, type ReactNode } from "react";
import { Link } from "react-router-dom";

export type Action = {
  icon: ReactNode;
  label: string;
  disabled?: boolean;
  disabledTooltip?: string | ReactNode;
} & (
  | {
      to: string;
      onClick?: never;
      target?: "_blank" | "_self" | "_parent" | "_top";
    }
  | {
      onClick: () => void;
      to?: never;
    }
);

export type ActionGroup = {
  actions: Action[];
};

type ActionMenuProps = PropsWithChildren<{
  groups: ActionGroup[];
  variant?: "transparent" | "primary";
}>;

const getDocumentDirection = () => {
  if (typeof document === "undefined") {
    return "ltr";
  }

  return document.documentElement.dir === "rtl" ? "rtl" : "ltr";
};

export const ActionMenu = ({
  groups,
  variant = "transparent",
  children,
}: ActionMenuProps) => {
  const direction = getDocumentDirection();
  const inner = children ?? (
    <IconButton size="small" variant={variant}>
      <EllipsisHorizontal />
    </IconButton>
  );

  return (
    <DropdownMenu dir={direction}>
      <DropdownMenu.Trigger asChild>{inner}</DropdownMenu.Trigger>
      <DropdownMenu.Content>
        {groups.map((group, groupIndex) => {
          if (!group.actions.length) {
            return null;
          }

          const isLast = groupIndex === groups.length - 1;

          return (
            <DropdownMenu.Group key={groupIndex}>
              {group.actions.map((action, actionIndex) => {
                const wrapDisabledTooltip = (node: ReactNode) =>
                  action.disabledTooltip && action.disabled ? (
                    <Tooltip content={action.disabledTooltip} side="right">
                      <div>{node}</div>
                    </Tooltip>
                  ) : (
                    node
                  );

                if ("onClick" in action) {
                  const onClick = action.onClick;
                  if (!onClick) {
                    return null;
                  }

                  const item = (
                    <DropdownMenu.Item
                      disabled={action.disabled}
                      onClick={(event: MouseEvent) => {
                        event.stopPropagation();
                        onClick();
                      }}
                      className={clx(
                        "[&_svg]:text-ui-fg-subtle flex items-center gap-x-2",
                        {
                          "[&_svg]:text-ui-fg-disabled": action.disabled,
                        },
                      )}
                    >
                      {action.icon}
                      <span>{action.label}</span>
                    </DropdownMenu.Item>
                  );

                  return <div key={actionIndex}>{wrapDisabledTooltip(item)}</div>;
                }

                return (
                  <DropdownMenu.Item
                    key={actionIndex}
                    className={clx(
                      "[&_svg]:text-ui-fg-subtle flex items-center gap-x-2",
                      {
                        "[&_svg]:text-ui-fg-disabled": action.disabled,
                      },
                    )}
                    asChild
                    disabled={action.disabled}
                  >
                    <Link
                      to={action.to}
                      target={action.target}
                      onClick={(event: MouseEvent) => event.stopPropagation()}
                    >
                      {action.icon}
                      <span>{action.label}</span>
                    </Link>
                  </DropdownMenu.Item>
                );
              })}
              {!isLast && <DropdownMenu.Separator />}
            </DropdownMenu.Group>
          );
        })}
      </DropdownMenu.Content>
    </DropdownMenu>
  );
};

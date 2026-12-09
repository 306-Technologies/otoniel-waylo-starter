// components/layout/page-header.tsx
import * as React from "react";
import { clx, Heading, Text } from "@medusajs/ui";

export type PageHeaderProps = {
  title: string;
  description?: string;
  /** Anything you want on the right side: buttons, dropdowns, etc. */
  actions?: React.ReactNode;
  className?: string;
  contentClassName?: string;
  actionsClassName?: string;
  headingClassName?: string;
  size?: "small" | "base";
};

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  description,
  actions,
  className = "",
  contentClassName = "",
  actionsClassName = "",
  headingClassName = "",
  size = "base",
}) => {
  return (
    <div
      className={clx(
        "flex lg:flex-row flex-col gap-4 justify-between",
        size === "small" ? "px-6 py-4" : "px-6 py-4",
        className,
      )}
    >
      <div className={clx(contentClassName, "max-w-lg")}>
        <Heading
          className={clx(headingClassName, "font-sans font-medium capitalize")}
          level={size === "small" ? "h2" : "h1"}
        >
          {title}
        </Heading>
        {description && (
          <Text
            size={size === "small" ? "xsmall" : "small"}
            className="font-normal font-sans text-ui-fg-subtle"
          >
            {description}
          </Text>
        )}
      </div>

      {actions && (
        <div
          className={clx("flex flex-row items-center gap-1", actionsClassName)}
        >
          {actions}
        </div>
      )}
    </div>
  );
};

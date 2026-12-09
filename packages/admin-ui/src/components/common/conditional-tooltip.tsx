import { type ReactNode } from "react";
import { Tooltip } from "@medusajs/ui";

type ConditionalTooltipProps = {
  showTooltip: boolean;
  content: ReactNode;
  children: ReactNode;
};

export const ConditionalTooltip = ({
  showTooltip,
  content,
  children,
}: ConditionalTooltipProps) => {
  if (!showTooltip) {
    return <>{children}</>;
  }

  return <Tooltip content={content}>{children}</Tooltip>;
};

import { Text } from "@medusajs/ui";
import type { ReactNode } from "react";

export type PreviewCardProps = {
  title: string;
  children: ReactNode;
};

/** A subtle box that shows what the current form settings will do. Neutral colors, so it stays calm in dark mode. */
export const PreviewCard = ({ title, children }: PreviewCardProps) => (
  <div className="bg-ui-bg-subtle border-ui-border-base flex flex-col gap-y-3 rounded-lg border px-5 py-4">
    <Text size="small" weight="plus">
      {title}
    </Text>
    {children}
  </div>
);

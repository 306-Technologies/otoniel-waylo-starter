import { Heading, Text } from "@medusajs/ui";
import { type ReactNode } from "react";

export type EmptyStateProps = {
  title: string;
  description: string;
  action?: ReactNode;
};

export const EmptyState = ({ title, description, action }: EmptyStateProps) => {
  return (
    <div className="flex flex-col items-center justify-center gap-4 px-6 py-12 border-t">
      <div className="text-center gap-2 flex flex-col">
        <Heading level="h3" className="text-base font-medium text-center">
          {title}
        </Heading>
        <Text size="small" className="text-ui-fg-subtle text-center">
          {description}
        </Text>
      </div>
      {action}
    </div>
  );
};

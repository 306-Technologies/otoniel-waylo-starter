import { Text, clx } from "@medusajs/ui";
import { type ReactNode } from "react";

type SectionRowProps = {
  title: string;
  value?: ReactNode | string | null;
  actions?: ReactNode;
  className?: string;
};

export const SectionRow = ({
  title,
  value,
  actions,
  className,
}: SectionRowProps) => {
  const isString = typeof value === "string" || value == null;

  return (
    <div
      className={clx(
        "grid w-full grid-cols-2 items-center gap-4 px-6 py-4 text-ui-fg-subtle",
        actions ? "grid-cols-[1fr_1fr_28px]" : undefined,
        className,
      )}
    >
      <Text size="small" weight="plus" leading="compact">
        {title}
      </Text>

      {isString ? (
        <Text
          size="small"
          leading="compact"
          className="min-w-0 whitespace-pre-line text-pretty break-words text-ui-fg-subtle"
        >
          {(value as string | null | undefined) ?? "-"}
        </Text>
      ) : (
        <div className="flex min-w-0 flex-wrap gap-1 break-words">{value}</div>
      )}

      {actions && <div>{actions}</div>}
    </div>
  );
};

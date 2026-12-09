import { clx } from "@medusajs/ui";

import { type ComponentPropsWithoutRef } from "react";

export const Skeleton = ({
  className,
  ...props
}: ComponentPropsWithoutRef<"div">) => {
  return (
    <div
      aria-hidden="true"
      className={clx("animate-pulse rounded-md bg-ui-bg-subtle", className)}
      {...props}
    />
  );
};

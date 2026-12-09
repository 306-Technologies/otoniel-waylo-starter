import { clx } from "@medusajs/ui";
import type { ReactNode } from "react";

export type TwoColumnLayoutProps = {
  firstCol: ReactNode;
  secondCol: ReactNode;
  classNames?: string;
};

export const TwoColumnLayout = ({
  firstCol,
  secondCol,
  classNames,
}: TwoColumnLayoutProps) => {
  return (
    <div
      className={clx(
        classNames,
        "flex w-full flex-col items-start gap-x-4 gap-y-3 xl:grid xl:grid-cols-[minmax(0,_1fr)_440px]",
      )}
    >
      <div className="flex w-full min-w-0 flex-col gap-y-3">{firstCol}</div>
      <div className="flex w-full flex-col gap-y-3 xl:mt-0">{secondCol}</div>
    </div>
  );
};

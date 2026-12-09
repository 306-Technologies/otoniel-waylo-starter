import { clx, Text } from "@medusajs/ui";
import type { HttpTypes } from "@medusajs/types";
import { type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Images, TriangleRightMini } from "@medusajs/icons";

export type ProductPreviewProps = {
  product: HttpTypes.AdminProduct;
  to?: string;
  className?: string;
  subtitle?: ReactNode;
  isLoading?: boolean;
};

export const ProductPreview = ({
  product,
  to,
  className,
  subtitle,
  isLoading,
}: ProductPreviewProps) => {
  const thumbnail = product.thumbnail ?? product.images?.[0]?.url ?? null;

  const content = (
    <div
      className={clx(
        "shadow-elevation-card-rest bg-ui-bg-base rounded-md px-2 py-2 transition-colors",
        to && "hover:bg-ui-bg-component-hover cursor-pointer",
        isLoading && "animate-pulse",
        className,
      )}
    >
      <div className="flex items-center gap-4">
        <div className="shadow-elevation-card-rest rounded-md h-10 w-10 flex items-center justify-center bg-ui-bg-base overflow-hidden">
          {thumbnail ? (
            <img
              src={thumbnail}
              alt={product.title}
              className="h-full w-full object-cover"
            />
          ) : (
            <Images className="text-ui-fg-subtle" />
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <Text>{product.title}</Text>
          <Text className="text-ui-fg-subtle" size="xsmall">
            {subtitle ?? product.handle}
          </Text>
        </div>

        {to && (
          <div className="size-7 flex items-center justify-center">
            <TriangleRightMini />
          </div>
        )}
      </div>
    </div>
  );

  if (to) {
    return <Link to={to}>{content}</Link>;
  }

  return content;
};

import { ExclamationCircle } from "@medusajs/icons";
import { Tooltip, clx } from "@medusajs/ui";
import { get, type FieldValues } from "react-hook-form";

import type {
  DataGridCellContainerProps,
  DataGridErrorRenderProps,
} from "../types";
import { DataGridRowErrorIndicator } from "./data-grid-row-error-indicator";

export const DataGridCellContainer = ({
  isAnchor,
  isSelected,
  isDragSelected,
  field,
  showOverlay,
  placeholder,
  innerProps,
  overlayProps,
  children,
  errors,
  rowErrors,
  outerComponent,
}: DataGridCellContainerProps & DataGridErrorRenderProps<FieldValues>) => {
  const error = get(errors, field);
  const hasError = Boolean(error);

  return (
    <div className="group/container relative size-full">
      <div
        className={clx(
          "bg-ui-bg-base group/cell relative flex size-full items-center gap-x-2 px-4 py-2.5 outline-none",
          {
            "bg-ui-tag-red-bg text-ui-tag-red-text":
              hasError && !isAnchor && !isSelected && !isDragSelected,
            "ring-ui-bg-interactive ring-2 ring-inset": isAnchor,
            "bg-ui-bg-highlight [&:has([data-field]:focus)]:bg-ui-bg-base":
              isSelected || isAnchor,
            "bg-ui-bg-subtle": isDragSelected && !isAnchor,
          },
        )}
        tabIndex={-1}
        {...innerProps}
      >
        {hasError ? (
          <div className="flex items-center justify-center">
            <Tooltip
              content={String(get(errors, field)?.message || "Invalid value")}
              delayDuration={0}
            >
              <ExclamationCircle className="text-ui-tag-red-icon z-[3]" />
            </Tooltip>
          </div>
        ) : null}
        {outerComponent}
        <div className="min-w-0 flex-1">{children}</div>
        {placeholder}
        <DataGridRowErrorIndicator rowErrors={rowErrors} />
      </div>
      {showOverlay ? (
        <button
          type="button"
          aria-label="grid overlay"
          className="absolute inset-0 z-[2]"
          {...overlayProps}
        />
      ) : null}
    </div>
  );
};

"use client";

import * as React from "react";
import {
  type Accept,
  type DropzoneOptions,
  type FileRejection,
  useDropzone,
} from "react-dropzone";
import { Button, clx, IconButton, Text } from "@medusajs/ui";
import { XMark } from "@medusajs/icons";

type DropzoneProps = Omit<React.ComponentProps<"div">, "onDrop"> &
  Omit<DropzoneOptions, "onDrop"> & {
    label?: React.ReactNode;
    description?: React.ReactNode;
    value?: string | null;
    onFilesSelected?: (files: File[]) => void;
    onRemove?: () => void;
    className?: string;
    contentClassName?: string;
    previewClassName?: string;
    emptyTitle?: React.ReactNode;
    emptyDescription?: React.ReactNode;
    accept?: Accept;
  };

function getRejectionMessage(fileRejections: readonly FileRejection[]) {
  return fileRejections[0]?.errors[0]?.message ?? null;
}

function Dropzone({
  className,
  contentClassName,
  previewClassName,
  label,
  description,
  value,
  onFilesSelected,
  onRemove,
  emptyTitle = "Drag and drop a file",
  emptyDescription = "or click to browse",
  accept = { "image/*": [] },
  multiple = false,
  maxFiles = 1,
  disabled,
  ...props
}: DropzoneProps) {
  const previewUrlRef = React.useRef<string | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = React.useState<string | null>(
    null,
  );

  React.useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  const setSelectedPreview = React.useCallback((file: File | null) => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }

    if (!file) {
      setLocalPreviewUrl(null);
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    previewUrlRef.current = objectUrl;
    setLocalPreviewUrl(objectUrl);
  }, []);

  const { getRootProps, getInputProps, isDragActive, fileRejections } =
    useDropzone({
      accept,
      multiple,
      maxFiles,
      disabled,
      onDrop: (acceptedFiles) => {
        setSelectedPreview(acceptedFiles[0] ?? null);
        onFilesSelected?.(acceptedFiles);
      },
      ...props,
    });

  const rejectionMessage = getRejectionMessage(fileRejections);
  const previewUrl = localPreviewUrl ?? value ?? null;
  const hasPreview = Boolean(previewUrl);

  const handleRemove = React.useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = null;
      }
      setLocalPreviewUrl(null);
      onRemove?.();
    },
    [onRemove],
  );

  return (
    <div className={clx("flex flex-col gap-2", className)}>
      {(label || description) && (
        <div className="flex flex-col gap-0.5">
          {label ? (
            <Text size="small" weight="plus">
              {label}
            </Text>
          ) : null}
          {description ? (
            <Text size="small" className="text-ui-fg-subtle">
              {description}
            </Text>
          ) : null}
        </div>
      )}

      <div
        {...getRootProps({
          className: clx(
            "group cursor-pointer overflow-hidden rounded-lg border border-dashed border-ui-border-base bg-ui-bg-base transition-colors hover:border-ui-border-strong hover:bg-ui-bg-base-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-border-interactive",
            isDragActive && "border-ui-border-interactive bg-ui-bg-base-hover",
            disabled && "cursor-not-allowed opacity-60",
          ),
        })}
        data-slot="dropzone"
        data-drag-active={isDragActive ? "true" : "false"}
      >
        <input {...getInputProps()} />

        <div
          className={clx(
            "flex min-h-40 flex-col justify-center gap-4",
            contentClassName,
          )}
        >
          {hasPreview ? (
            <div className={clx("relative", previewClassName)}>
              
              <img
                src={previewUrl ?? undefined}
                alt="Selected upload preview"
                className="h-full w-full object-cover"
              />
              <IconButton
                type="button"
                className="absolute right-2 top-2 z-10 "
                onClick={handleRemove}
                aria-label="Remove image"
              >
                <XMark />
              </IconButton>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center gap-3 text-center p-4 sm:p-6">
              <span aria-hidden="true" className="text-xl leading-none">
                +
              </span>

              <div className="flex flex-col gap-0.5">
                <Text size="small" weight="plus">
                  {emptyTitle}
                </Text>
                <Text size="small" className="text-ui-fg-subtle">
                  {emptyDescription}
                </Text>
              </div>
            </div>
          )}
        </div>
      </div>

      {rejectionMessage ? (
        <Text size="xsmall" className="text-ui-fg-error px-1">
          {rejectionMessage}
        </Text>
      ) : null}
    </div>
  );
}

export { Dropzone };
export type { DropzoneProps };

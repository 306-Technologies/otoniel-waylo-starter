import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { cn } from "../lib/utils.js";
import { Spinner } from "./spinner.js";

const buttonVariants = cva(
  [
    "relative inline-flex w-fit items-center justify-center gap-x-1.5 overflow-hidden rounded font-medium outline-none transition",
    "disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground/60 disabled:shadow-outline",
  ],
  {
    variants: {
      variant: {
        primary:
          "bg-primary text-primary-foreground hover:bg-primary/90 active:bg-primary/80 focus-visible:shadow-focus",
        secondary:
          "bg-card text-foreground shadow-outline hover:bg-muted active:bg-muted focus-visible:shadow-outline-focus",
        outline:
          "bg-transparent shadow-outline hover:bg-muted active:bg-muted focus-visible:shadow-outline-focus",
        transparent:
          "bg-transparent text-foreground hover:bg-muted active:bg-muted focus-visible:bg-card focus-visible:shadow-outline-focus disabled:bg-transparent disabled:shadow-none",
        danger:
          "bg-destructive text-destructive-foreground hover:bg-destructive/90 active:bg-destructive/80 focus-visible:shadow-focus",
      },
      size: {
        small: "px-2 py-1 text-sm leading-5",
        base: "px-3 py-1.5 text-sm leading-5",
        large: "px-4 py-2.5 text-sm leading-5",
        xlarge: "px-5 py-3.5 text-base leading-5",
      },
    },
    defaultVariants: { variant: "primary", size: "base" },
  },
);

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & {
    /** Renders the child element (a link, say) with the button's styles. */
    asChild?: boolean;
    /** Covers the label with a spinner and disables the button. */
    isLoading?: boolean;
  };

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      asChild = false,
      isLoading = false,
      disabled,
      children,
      ...props
    },
    ref,
  ) => {
    const Component = asChild ? Slot : "button";
    return (
      <Component
        ref={ref}
        className={cn(buttonVariants({ variant, size }), className)}
        disabled={disabled || isLoading}
        aria-busy={isLoading || undefined}
        {...props}
      >
        {isLoading && !asChild ? (
          <>
            <span className="absolute inset-0 flex items-center justify-center bg-muted">
              <Spinner />
            </span>
            {children}
          </>
        ) : (
          children
        )}
      </Component>
    );
  },
);
Button.displayName = "Button";

const iconButtonVariants = cva(
  "inline-flex w-fit items-center justify-center overflow-hidden rounded text-muted-foreground outline-none transition disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground/60 disabled:shadow-outline",
  {
    variants: {
      variant: {
        primary:
          "bg-card shadow-outline hover:bg-muted active:bg-muted focus-visible:shadow-outline-focus",
        transparent:
          "bg-transparent hover:bg-muted active:bg-muted focus-visible:bg-card focus-visible:shadow-outline-focus disabled:bg-transparent disabled:shadow-none",
      },
      size: {
        "2xsmall": "size-5",
        xsmall: "size-6 p-1",
        small: "size-7 p-1",
        base: "size-8 p-1.5",
        large: "size-10 p-2.5",
        xlarge: "size-12 p-3.5",
      },
    },
    defaultVariants: { variant: "primary", size: "base" },
  },
);

type IconButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof iconButtonVariants> & { asChild?: boolean };

const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Component = asChild ? Slot : "button";
    return (
      <Component
        ref={ref}
        className={cn(iconButtonVariants({ variant, size }), className)}
        {...props}
      />
    );
  },
);
IconButton.displayName = "IconButton";

export { Button, buttonVariants, IconButton, iconButtonVariants };
export type { ButtonProps, IconButtonProps };

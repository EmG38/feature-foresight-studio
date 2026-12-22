import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 disabled:cursor-not-allowed [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-linear-to-r from-brand-500 to-fuchsia-500 text-white hover:from-brand-600 hover:to-fuchsia-600 active:from-brand-700 active:to-fuchsia-700 disabled:from-neutral-200 disabled:to-neutral-200 disabled:text-neutral-400 disabled:opacity-100",
        destructive: "bg-error-500 text-white hover:bg-error-600 active:bg-error-800 disabled:bg-neutral-100 disabled:text-neutral-300 disabled:opacity-100",
        outline: "border border-neutral-300 bg-background text-neutral-950 hover:border-neutral-400 active:border-neutral-500 disabled:border-neutral-200 disabled:text-neutral-300 disabled:opacity-100",
        secondary: "text-neutral-950 hover:bg-neutral-50 active:bg-neutral-100 disabled:text-neutral-300 disabled:opacity-100",
        ghost: "text-neutral-950 hover:bg-neutral-50 active:bg-neutral-100 disabled:text-neutral-300 disabled:opacity-100",
        link: "text-brand-500 hover:text-brand-600 active:text-brand-700 disabled:text-neutral-300 disabled:opacity-100",
        /* Design-system library (Buttons sheet): default · hover · pressed · disabled · loading */
        brand:
          "bg-linear-to-r from-brand-500 to-fuchsia-500 text-white hover:from-brand-600 hover:to-fuchsia-600 active:from-brand-700 active:to-fuchsia-700 disabled:from-neutral-200 disabled:to-neutral-200 disabled:text-neutral-400 disabled:opacity-100",
        "brand-outline":
          "border border-brand-500 bg-background text-brand-500 hover:border-brand-600 hover:text-brand-600 active:border-brand-700 active:text-brand-700 disabled:border-neutral-200 disabled:text-neutral-300 disabled:opacity-100",
        warning:
          "bg-warning-500 text-white hover:bg-warning-600 active:bg-warning-700 disabled:bg-neutral-100 disabled:text-neutral-300 disabled:opacity-100",
        "warning-outline":
          "border border-warning-500 bg-background text-warning-500 hover:border-warning-600 hover:text-warning-600 active:text-warning-700 disabled:border-neutral-200 disabled:text-neutral-300 disabled:opacity-100",
        neutral:
          "border border-neutral-300 bg-background text-neutral-950 hover:border-neutral-400 active:border-neutral-500 disabled:border-neutral-200 disabled:text-neutral-300 disabled:opacity-100",
        "neutral-ghost":
          "text-neutral-950 hover:bg-neutral-50 active:bg-neutral-100 disabled:text-neutral-300 disabled:opacity-100",
        danger:
          "bg-error-500 text-white hover:bg-error-600 active:bg-error-800 disabled:bg-neutral-100 disabled:text-neutral-300 disabled:opacity-100",
        "danger-outline":
          "border border-error-500 bg-background text-error-500 hover:bg-error-0 active:bg-error-50 active:text-error-700 disabled:border-neutral-200 disabled:text-neutral-300 disabled:opacity-100",
        "brand-text":
          "text-brand-500 hover:text-brand-600 active:text-brand-700 disabled:text-neutral-300 disabled:opacity-100",
        success:
          "bg-success-500 text-white hover:bg-success-700 active:bg-success-800 disabled:bg-neutral-100 disabled:text-neutral-300 disabled:opacity-100",
        "success-outline":
          "border border-success-500 bg-background text-success-500 hover:text-success-700 active:text-success-800 disabled:border-neutral-200 disabled:text-neutral-300 disabled:opacity-100",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-10 rounded-md px-8",
        icon: "h-10 w-10",
        "icon-sm": "h-8 w-8",
        /** Small buttons inside a card header (Remove Role, View Applicants List): 28px. */
        "ds-xs": "h-7 px-2.5 text-xs leading-4 font-medium [&_svg]:size-3.5",
        "ds-sm": "h-8 px-3 text-xs leading-4 font-medium",
        "ds-36": "h-9 px-3.5 text-[13px] leading-5 font-medium",
        "ds-md": "h-10 px-4 text-sm leading-5 font-medium",
        "ds-lg": "h-12 px-6 text-base leading-6 font-medium",
      },
    },
    defaultVariants: {
      variant: "brand",
      size: "ds-md",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  /** Shows "Loading..." styling: keeps the variant colors, blocks clicks. */
  loading?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, loading = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp className={cn(buttonVariants({ variant, size, className }), loading && "pointer-events-none")}
        aria-busy={loading || undefined}
        ref={ref}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };

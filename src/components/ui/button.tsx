import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold ring-offset-background transition-[background-color,border-color,color,box-shadow] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary-hover",
        /* The signature action. At most one per view. */
        accent: "bg-lime text-lime-foreground hover:bg-lime-hover",
        destructive: "bg-destructive-ink text-destructive-foreground hover:bg-destructive-ink/90",
        /* Reversible or row-level destructive actions. */
        destructiveOutline: "border border-destructive/35 bg-card text-destructive-ink hover:border-destructive/60 hover:bg-destructive-surface",
        outline: "border border-input bg-card text-forest hover:border-eucalyptus hover:bg-leaf",
        secondary: "bg-secondary text-secondary-foreground hover:bg-mist",
        ghost: "text-forest hover:bg-forest/[0.07]",
        /* For forest surfaces. */
        onForest: "border border-white/25 bg-transparent text-white hover:border-white/50 hover:bg-white/10 focus-visible:ring-lime focus-visible:ring-offset-forest",
        link: "text-forest underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-md px-3 text-[0.8125rem]",
        lg: "h-12 rounded-lg px-6 text-[0.9375rem]",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };

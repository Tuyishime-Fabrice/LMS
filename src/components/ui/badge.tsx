import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium leading-5 transition-colors [&_svg]:size-3 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "border-transparent bg-forest text-forest-foreground",
        secondary: "border-transparent bg-leaf text-leaf-foreground",
        accent: "border-transparent bg-lime text-lime-foreground",
        success: "border-transparent bg-success-surface text-success-ink",
        warning: "border-transparent bg-warning-surface text-warning-ink",
        info: "border-transparent bg-info-surface text-info-ink",
        destructive: "border-transparent bg-destructive-surface text-destructive-ink",
        outline: "border-input text-slate-green",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };

import * as React from "react";
import * as TabsPrimitive from "@radix-ui/react-tabs";

import { cn } from "@/lib/utils";

const Tabs = TabsPrimitive.Root;

/** "segment" switches a view inside a page; "line" splits a whole page into parts. */
type TabsVariant = "segment" | "line";
const TabsVariantContext = React.createContext<TabsVariant>("segment");

const listStyles: Record<TabsVariant, string> = {
  segment: "inline-flex h-10 items-center justify-center rounded-lg border border-border bg-muted p-[3px] text-muted-foreground",
  line: "flex h-11 w-full items-stretch gap-6 overflow-x-auto border-b text-muted-foreground [scrollbar-width:none]",
};

const triggerStyles: Record<TabsVariant, string> = {
  segment: "h-full rounded-[7px] px-3.5 data-[state=active]:bg-card data-[state=active]:shadow-[0_1px_2px_hsl(var(--forest)/0.12)]",
  line: "shrink-0 border-b-2 border-transparent data-[state=active]:border-forest",
};

const TabsList = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List> & { variant?: TabsVariant }
>(({ className, variant = "segment", ...props }, ref) => (
  <TabsVariantContext.Provider value={variant}>
    <TabsPrimitive.List ref={ref} className={cn(listStyles[variant], className)} {...props} />
  </TabsVariantContext.Provider>
));
TabsList.displayName = TabsPrimitive.List.displayName;

const TabsTrigger = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>
>(({ className, ...props }, ref) => {
  const variant = React.useContext(TabsVariantContext);
  return (
    <TabsPrimitive.Trigger
      ref={ref}
      className={cn(
        "inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium ring-offset-background transition-colors hover:text-forest data-[state=active]:font-semibold data-[state=active]:text-forest [&_svg]:size-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50",
        triggerStyles[variant],
        className,
      )}
      {...props}
    />
  );
});
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName;

const TabsContent = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Content
    ref={ref}
    className={cn(
      "mt-5 ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
      className,
    )}
    {...props}
  />
));
TabsContent.displayName = TabsPrimitive.Content.displayName;

export { Tabs, TabsList, TabsTrigger, TabsContent };

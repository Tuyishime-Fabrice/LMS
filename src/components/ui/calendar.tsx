import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { DayPicker } from "react-day-picker";

import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

export type CalendarProps = React.ComponentProps<typeof DayPicker>;

function Calendar({ className, classNames, showOutsideDays = true, ...props }: CalendarProps) {
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn("p-3", className)}
      classNames={{
        months: "flex flex-col gap-4 sm:flex-row",
        month: "w-full space-y-3",
        caption: "relative flex h-8 items-center px-1",
        caption_label: "text-sm font-semibold text-forest",
        nav: "absolute right-0 flex items-center",
        nav_button: cn(
          buttonVariants({ variant: "ghost" }),
          "h-8 w-8 p-0 text-muted-foreground hover:text-forest",
        ),
        nav_button_previous: "",
        nav_button_next: "",
        table: "w-full border-collapse",
        head_row: "flex",
        head_cell: "flex-1 text-xs font-medium text-muted-foreground",
        row: "mt-1 flex w-full",
        cell: "relative h-9 flex-1 p-0 text-center text-sm focus-within:z-20",
        day: cn(buttonVariants({ variant: "ghost" }), "tabular mx-auto h-9 w-9 p-0 font-normal aria-selected:opacity-100"),
        day_range_end: "day-range-end",
        day_selected:
          "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground",
        day_today: "[&:not([aria-selected])]:font-semibold [&:not([aria-selected])]:text-forest [&:not([aria-selected])]:shadow-[inset_0_0_0_1.5px_hsl(var(--eucalyptus))]",
        day_outside:
          "day-outside text-muted-foreground",
        day_disabled: "text-muted-foreground line-through decoration-muted-foreground/60",
        day_range_middle: "aria-selected:bg-accent aria-selected:text-accent-foreground",
        day_hidden: "invisible",
        ...classNames,
      }}
      components={{
        IconLeft: ({ ..._props }) => <ChevronLeft className="h-4 w-4" />,
        IconRight: ({ ..._props }) => <ChevronRight className="h-4 w-4" />,
      }}
      {...props}
    />
  );
}
Calendar.displayName = "Calendar";

export { Calendar };

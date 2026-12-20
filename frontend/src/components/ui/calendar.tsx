import * as React from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
} from "lucide-react";
import { DayPicker, type DropdownProps } from "react-day-picker";
import { id } from "date-fns/locale";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export type CalendarProps = React.ComponentProps<typeof DayPicker>;

const DEFAULT_START_MONTH = new Date(2020, 0);
const DEFAULT_END_MONTH = new Date(2035, 11);

function CalendarDropdown({
  value,
  onChange,
  options,
  disabled,
  "aria-label": ariaLabel,
  className,
}: DropdownProps) {
  const selectedValue = value !== undefined ? String(value) : "";

  const handleValueChange = (nextValue: string) => {
    const syntheticEvent = {
      target: { value: nextValue },
    } as React.ChangeEvent<HTMLSelectElement>;
    onChange?.(syntheticEvent);
  };

  return (
    <Select
      value={selectedValue}
      onValueChange={handleValueChange}
      disabled={disabled}
    >
      <SelectTrigger
        aria-label={ariaLabel}
        className={cn(
          "h-8 w-auto gap-1 rounded-lg border-homey-soft-border bg-white px-2 font-sans text-[13px] font-semibold tabular-nums capitalize text-homey-dark hover:bg-homey-soft-tint/45 focus-visible:ring-2",
          className
        )}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent
        data-homey-calendar-select="true"
        position="popper"
        align="center"
        className="z-[60] max-h-56 rounded-xl border-homey-soft-border bg-white font-sans shadow-[0_12px_30px_rgba(24,36,29,0.14)]"
        onClick={(e) => e.stopPropagation()}
      >
        {options?.map((option) => (
          <SelectItem
            key={option.value}
            value={String(option.value)}
            disabled={option.disabled}
            className="capitalize tabular-nums"
          >
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  captionLayout = "dropdown",
  startMonth = DEFAULT_START_MONTH,
  endMonth = DEFAULT_END_MONTH,
  locale = id,
  weekStartsOn = 1,
  ...props
}: CalendarProps) {
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      captionLayout={captionLayout}
      startMonth={startMonth}
      endMonth={endMonth}
      locale={locale}
      weekStartsOn={weekStartsOn}
      labels={{
        labelPrevious: () => "Bulan sebelumnya",
        labelNext: () => "Bulan berikutnya",
        labelMonthDropdown: () => "Pilih bulan",
        labelYearDropdown: () => "Pilih tahun",
      }}
      className={cn("font-sans p-3 select-none", className)}
      classNames={{
        root: "w-fit font-sans",
        months: "relative flex flex-col gap-3",
        month: "flex min-w-[264px] flex-col gap-3",
        month_caption: "flex h-9 items-center justify-center px-9",
        dropdowns: "inline-flex items-center justify-center gap-1.5",
        months_dropdown: "capitalize",
        years_dropdown: "tabular-nums",
        caption_label:
          "inline-flex h-8 items-center gap-1 whitespace-nowrap px-2 font-sans text-[13px] font-semibold tracking-[-0.01em] tabular-nums text-homey-dark capitalize select-none",
        nav: "pointer-events-none absolute inset-x-0 top-0 z-10 flex h-9 items-center justify-between",
        button_previous:
          "pointer-events-auto inline-flex h-8 w-8 items-center justify-center rounded-full border border-homey-soft-border bg-white text-homey-dark transition-colors duration-150 hover:border-homey-sage hover:bg-homey-soft-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-homey-forest/30 disabled:pointer-events-none disabled:opacity-40 cursor-pointer",
        button_next:
          "pointer-events-auto inline-flex h-8 w-8 items-center justify-center rounded-full border border-homey-soft-border bg-white text-homey-dark transition-colors duration-150 hover:border-homey-sage hover:bg-homey-soft-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-homey-forest/30 disabled:pointer-events-none disabled:opacity-40 cursor-pointer",
        month_grid: "w-full border-collapse font-sans",
        weekdays: "mb-1 grid grid-cols-7",
        weekday:
          "flex h-8 w-9 items-center justify-center font-sans text-[12px] font-medium text-homey-muted",
        weeks: "flex flex-col gap-1",
        week: "grid grid-cols-7",
        day: "relative h-9 w-9 p-0 text-center font-sans text-[13.5px] font-normal tabular-nums",
        day_button:
          "inline-flex h-9 w-9 items-center justify-center rounded-full font-sans text-[13.5px] font-normal tabular-nums text-homey-dark transition-colors duration-150 hover:bg-homey-soft-tint hover:text-homey-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-homey-forest/30 cursor-pointer",
        selected:
          "[&>button]:bg-homey-forest [&>button]:text-white [&>button]:font-semibold [&>button]:hover:bg-homey-forest-hover [&>button]:hover:text-white",
        today:
          "[&>button]:border [&>button]:border-homey-sage [&>button]:font-semibold [&>button]:text-homey-forest",
        outside:
          "text-homey-muted/45 [&>button]:text-homey-muted/45 [&>button]:hover:bg-homey-soft-tint/50",
        disabled:
          "opacity-40 [&>button]:cursor-not-allowed [&>button]:hover:bg-transparent",
        hidden: "invisible",
        ...classNames,
      }}
      components={{
        Dropdown: CalendarDropdown,
        Chevron: ({ orientation, className: iconClassName }) => {
          if (orientation === "left") {
            return (
              <ChevronLeft
                className={cn("h-4 w-4", iconClassName)}
                strokeWidth={1.75}
                aria-hidden="true"
              />
            );
          }
          if (orientation === "right") {
            return (
              <ChevronRight
                className={cn("h-4 w-4", iconClassName)}
                strokeWidth={1.75}
                aria-hidden="true"
              />
            );
          }
          if (orientation === "up") {
            return (
              <ChevronUp
                className={cn("h-3.5 w-3.5 text-homey-muted", iconClassName)}
                strokeWidth={1.75}
                aria-hidden="true"
              />
            );
          }
          return (
            <ChevronDown
              className={cn("h-3.5 w-3.5 text-homey-muted", iconClassName)}
              strokeWidth={1.75}
              aria-hidden="true"
            />
          );
        },
      }}
      {...props}
    />
  );
}
Calendar.displayName = "Calendar";

export { Calendar };

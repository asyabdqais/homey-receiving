import * as React from "react";
import { format, isValid, parse } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import { Calendar as CalendarIcon } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export interface DatePickerProps {
  id?: string;
  value: string;
  onChange: (isoDate: string) => void;
  placeholder?: string;
  hasError?: boolean;
  disabled?: boolean;
  className?: string;
  "aria-describedby"?: string;
}

function parseIsoDate(isoValue: string): Date | undefined {
  const trimmed = (isoValue || "").trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return undefined;
  const parsed = parse(trimmed, "yyyy-MM-dd", new Date());
  return isValid(parsed) ? parsed : undefined;
}

const DatePicker = React.forwardRef<HTMLButtonElement, DatePickerProps>(
  (
    {
      id,
      value,
      onChange,
      placeholder = "Pilih tanggal",
      hasError = false,
      disabled = false,
      className,
      "aria-describedby": ariaDescribedBy,
    },
    ref
  ) => {
    const selectedDate = React.useMemo(() => parseIsoDate(value), [value]);
    const [open, setOpen] = React.useState(false);
    const [month, setMonth] = React.useState<Date>(
      () => selectedDate ?? new Date()
    );

    React.useEffect(() => {
      if (selectedDate) {
        setMonth(selectedDate);
      }
    }, [selectedDate]);

    const handleOpenChange = (nextOpen: boolean) => {
      if (nextOpen) {
        setMonth(selectedDate ?? new Date());
      }
      setOpen(nextOpen);
    };

    const labelTanggal = selectedDate
      ? format(selectedDate, "d MMMM yyyy", { locale: idLocale })
      : "";

    const handleSelect = (day: Date | undefined) => {
      if (!day) {
        onChange("");
        setOpen(false);
        return;
      }
      onChange(format(day, "yyyy-MM-dd"));
      setMonth(day);
      setOpen(false);
    };

    const handleHariIni = () => {
      const hariIni = new Date();
      onChange(format(hariIni, "yyyy-MM-dd"));
      setMonth(hariIni);
      setOpen(false);
    };

    const handleBersihkan = () => {
      onChange("");
      setMonth(new Date());
      setOpen(false);
    };

    return (
      <Popover open={open} onOpenChange={handleOpenChange}>
        <PopoverTrigger asChild>
          <button
            ref={ref}
            id={id}
            type="button"
            disabled={disabled}
            aria-invalid={hasError ? true : undefined}
            aria-describedby={ariaDescribedBy}
            className={cn(
              "flex h-10 w-full items-center justify-between gap-2 rounded-xl border border-homey-input-border bg-white px-3.5 text-left font-sans text-[14.5px] transition-[border-color,box-shadow] duration-150 focus-visible:border-homey-forest focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-homey-forest/20 disabled:cursor-not-allowed disabled:opacity-55 cursor-pointer",
              labelTanggal ? "text-homey-dark" : "text-homey-muted/75",
              hasError &&
                "border-homey-danger bg-homey-danger-tint/35 focus-visible:border-homey-danger focus-visible:ring-homey-danger/20",
              className
            )}
          >
            <span className="truncate font-sans tabular-nums">
              {labelTanggal || placeholder}
            </span>
            <CalendarIcon
              className="h-4 w-4 shrink-0 text-homey-muted"
              strokeWidth={1.65}
              aria-hidden="true"
            />
          </button>
        </PopoverTrigger>

        <PopoverContent
          align="start"
          onPointerDownOutside={(e) => {
            const target = e.target as HTMLElement | null;
            if (target?.closest('[data-homey-calendar-select="true"]')) {
              e.preventDefault();
            }
          }}
          onInteractOutside={(e) => {
            const target = e.target as HTMLElement | null;
            if (target?.closest('[data-homey-calendar-select="true"]')) {
              e.preventDefault();
            }
          }}
        >
          <Calendar
            mode="single"
            selected={selectedDate}
            onSelect={handleSelect}
            month={month}
            onMonthChange={setMonth}
            locale={idLocale}
            autoFocus
          />

          <div className="flex items-center justify-between border-t border-homey-soft-border px-3 py-2.5 font-sans">
            <button
              type="button"
              onClick={handleBersihkan}
              disabled={!value}
              className="rounded-lg px-2.5 py-1 text-[13px] font-medium text-homey-muted transition-colors duration-150 hover:bg-homey-soft-tint/70 hover:text-homey-dark disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-homey-forest/30"
            >
              Bersihkan
            </button>
            <button
              type="button"
              onClick={handleHariIni}
              className="rounded-lg px-2.5 py-1 text-[13px] font-semibold text-homey-forest transition-colors duration-150 hover:bg-homey-soft-tint cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-homey-forest/30"
            >
              Hari ini
            </button>
          </div>
        </PopoverContent>
      </Popover>
    );
  }
);
DatePicker.displayName = "DatePicker";

export { DatePicker };

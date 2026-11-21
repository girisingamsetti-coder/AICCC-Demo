"use client";

import { useState } from "react";
import { Calendar as CalendarIcon, ChevronDown, X } from "lucide-react";
import { format, parseISO, isValid } from "date-fns";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";
import type { DateRange } from "react-day-picker";

function safeParse(s: string): Date | undefined {
  if (!s) return undefined;
  const d = parseISO(s);
  return isValid(d) ? d : undefined;
}

function triggerLabel(from: string, to: string): string {
  if (!from && !to) return "Select Date Range";
  if (from && to) {
    const f = safeParse(from);
    const t = safeParse(to);
    if (f && t) return `${format(f, "dd MMM yyyy")} - ${format(t, "dd MMM yyyy")}`;
  }
  if (from) {
    const f = safeParse(from);
    if (f) return `${format(f, "dd MMM yyyy")} - ...`;
  }
  return "Select Date Range";
}

interface Props {
  dateFrom: string;
  dateTo: string;
  minDate: string;
  maxDate: string;
  onFromChange: (date: string) => void;
  onToChange: (date: string) => void;
}

export function DateRangePicker({
  dateFrom,
  dateTo,
  minDate,
  maxDate,
  onFromChange,
  onToChange,
}: Props) {
  const [open, setOpen] = useState(false);

  const range: DateRange = {
    from: safeParse(dateFrom),
    to: safeParse(dateTo),
  };

  const minD = safeParse(minDate);
  const maxD = safeParse(maxDate);

  function handleSelect(r: DateRange | undefined) {
    if (r?.from) {
      onFromChange(format(r.from, "yyyy-MM-dd"));
    } else {
      onFromChange("");
    }
    if (r?.to) {
      onToChange(format(r.to, "yyyy-MM-dd"));
    } else if (!r?.from) {
      onToChange("");
    }
    // Don't auto-close — let the user click "Apply" to confirm
  }

  function handleClear() {
    onFromChange("");
    onToChange("");
  }

  return (
    <div className="flex items-end gap-1.5">
      <div className="flex flex-col gap-0.5">
        <span className="text-[9px] font-semibold uppercase tracking-wide text-slate-400">
          Date Range
        </span>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              className={cn(
                "flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 outline-none transition focus:border-[#8B1E3F] focus:bg-white focus:ring-2 focus:ring-[#8B1E3F]/10",
                open && "border-[#8B1E3F] bg-white ring-2 ring-[#8B1E3F]/10"
              )}
            >
              <CalendarIcon className="h-3.5 w-3.5 text-[#8B1E3F]" />
              <span
                className={cn(
                  "whitespace-nowrap",
                  !dateFrom && !dateTo && "text-slate-400"
                )}
              >
                {triggerLabel(dateFrom, dateTo)}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
            </button>
          </PopoverTrigger>
          <PopoverContent
            className="w-auto p-0"
            align="end"
            sideOffset={4}
          >
            <Calendar
              mode="range"
              selected={range}
              onSelect={handleSelect}
              numberOfMonths={1}
              disabled={(date) => {
                if (minD && date < minD) return true;
                if (maxD && date > maxD) return true;
                return false;
              }}
            />
            {/* Footer with Clear + Apply */}
            <div className="flex items-center justify-between border-t border-slate-100 p-2">
              <button
                type="button"
                onClick={handleClear}
                className="rounded-lg px-2.5 py-1 text-[11px] font-semibold text-slate-500 transition hover:bg-slate-50 hover:text-red-600"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg bg-[#8B1E3F] px-3 py-1 text-[11px] font-bold text-white shadow-sm transition hover:bg-[#7A1A37]"
              >
                Apply
              </button>
            </div>
          </PopoverContent>
        </Popover>
      </div>
      {(dateFrom || dateTo) && (
        <button
          onClick={handleClear}
          className="flex h-8 items-center rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-500 transition hover:bg-slate-50 hover:text-red-600"
          title="Clear dates"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

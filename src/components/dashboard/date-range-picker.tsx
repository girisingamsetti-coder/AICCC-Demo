"use client";

import { useState } from "react";
import { Calendar as CalendarIcon, ChevronDown, X } from "lucide-react";
import { format, subDays, parseISO, isValid } from "date-fns";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";
import type { DateRange } from "react-day-picker";

function safeParse(s: string): Date | undefined {
  if (!s) return undefined;
  const d = parseISO(s);
  return isValid(d) ? d : undefined;
}

function triggerLabel(
  from: string,
  to: string,
  minDate: string,
  maxDate: string
): string {
  if (!from && !to) return "Select Date";
  const preset = detectPreset(from, to, minDate, maxDate);
  if (preset !== "custom") {
    return PRESETS.find((p) => p.key === preset)?.label || "Select Date";
  }
  if (from && to) {
    const f = safeParse(from);
    const t = safeParse(to);
    if (f && t) {
      if (f.getTime() === t.getTime()) return format(f, "dd MMM yyyy");
      return `${format(f, "dd MMM yyyy")} - ${format(t, "dd MMM yyyy")}`;
    }
  }
  if (from) {
    const f = safeParse(from);
    if (f) return `${format(f, "dd MMM yyyy")} - ...`;
  }
  return "Select Date";
}

type Preset = "overall" | "today" | "yesterday" | "last7" | "last30" | "custom";

const PRESETS: { key: Preset; label: string }[] = [
  { key: "overall", label: "Overall" },
  { key: "today", label: "Today" },
  { key: "yesterday", label: "Yesterday" },
  { key: "last7", label: "Last 7 Days" },
  { key: "last30", label: "Last 30 Days" },
  { key: "custom", label: "Custom" },
];

function detectPreset(from: string, to: string, minDate: string, maxDate: string): Preset {
  if (!from && !to) return "custom";
  if (minDate && maxDate && from === minDate && to === maxDate) return "overall";
  const realToday = new Date();
  const today = format(realToday, "yyyy-MM-dd");
  if (from === today && to === today) return "today";
  const yesterday = format(subDays(realToday, 1), "yyyy-MM-dd");
  if (from === yesterday && to === yesterday) return "yesterday";
  const last7Start = format(subDays(realToday, 6), "yyyy-MM-dd");
  if (from === last7Start && to === today) return "last7";
  const last30Start = format(subDays(realToday, 29), "yyyy-MM-dd");
  if (from === last30Start && to === today) return "last30";
  return "custom";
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
  // Pending state — only applied when user clicks "Apply"
  const [pendingFrom, setPendingFrom] = useState(dateFrom);
  const [pendingTo, setPendingTo] = useState(dateTo);

  // Sync pending when popover opens
  function handleOpenChange(o: boolean) {
    setOpen(o);
    if (o) {
      setPendingFrom(dateFrom);
      setPendingTo(dateTo);
    }
  }

  const activePreset = detectPreset(dateFrom, dateTo, minDate, maxDate);
  const currentPreset = detectPreset(pendingFrom, pendingTo, minDate, maxDate);

  const range: DateRange = {
    from: safeParse(pendingFrom),
    to: safeParse(pendingTo),
  };

  const minD = safeParse(minDate);
  const maxD = safeParse(maxDate);

  function handlePresetClick(preset: Preset) {
    const realToday = new Date();
    switch (preset) {
      case "overall":
        if (minD) setPendingFrom(format(minD, "yyyy-MM-dd"));
        if (maxD) setPendingTo(format(maxD, "yyyy-MM-dd"));
        break;
      case "today":
        setPendingFrom(format(realToday, "yyyy-MM-dd"));
        setPendingTo(format(realToday, "yyyy-MM-dd"));
        break;
      case "yesterday":
        setPendingFrom(format(subDays(realToday, 1), "yyyy-MM-dd"));
        setPendingTo(format(subDays(realToday, 1), "yyyy-MM-dd"));
        break;
      case "last7":
        setPendingFrom(format(subDays(realToday, 6), "yyyy-MM-dd"));
        setPendingTo(format(realToday, "yyyy-MM-dd"));
        break;
      case "last30":
        setPendingFrom(format(subDays(realToday, 29), "yyyy-MM-dd"));
        setPendingTo(format(realToday, "yyyy-MM-dd"));
        break;
      case "custom":
        // Keep current pending values — user will pick from calendar
        break;
    }
  }

  function handleCalendarSelect(r: DateRange | undefined) {
    if (r?.from) setPendingFrom(format(r.from, "yyyy-MM-dd"));
    else setPendingFrom("");
    if (r?.to) setPendingTo(format(r.to, "yyyy-MM-dd"));
    else if (!r?.from) setPendingTo("");
  }

  function handleApply() {
    onFromChange(pendingFrom);
    onToChange(pendingTo);
    setOpen(false);
  }

  function handleCancel() {
    setPendingFrom(dateFrom);
    setPendingTo(dateTo);
    setOpen(false);
  }

  function handleClear() {
    setPendingFrom("");
    setPendingTo("");
    onFromChange("");
    onToChange("");
    setOpen(false);
  }

  function handleResetToOverall() {
    setPendingFrom(minDate);
    setPendingTo(maxDate);
    onFromChange(minDate);
    onToChange(maxDate);
    setOpen(false);
  }

  return (
    <div className="flex items-end gap-1.5">
      <div className="flex flex-col gap-0.5">
        <span className="text-[9px] font-semibold uppercase tracking-wide text-slate-400">
          Date Range
        </span>
        <Popover open={open} onOpenChange={handleOpenChange}>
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
                {triggerLabel(dateFrom, dateTo, minDate, maxDate)}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
            </button>
          </PopoverTrigger>
          <PopoverContent
            className="w-auto p-0"
            align="end"
            sideOffset={4}
          >
            {/* Two-column layout: presets on left, calendar on right */}
            <div className="flex">
              {/* Left column — presets */}
              <div className="flex w-[120px] flex-col gap-1 border-r border-slate-100 bg-[#FDF6EE]/40 p-2">
                {PRESETS.map((p) => {
                  const isActive = currentPreset === p.key;
                  return (
                    <button
                      key={p.key}
                      type="button"
                      onClick={() => handlePresetClick(p.key)}
                      className={cn(
                        "rounded-lg px-2.5 py-1.5 text-left text-[11px] font-semibold transition",
                        isActive
                          ? "border border-[#8B1E3F] bg-white text-[#8B1E3F] shadow-sm"
                          : "border border-transparent bg-[#FDF0E7] text-[#8B1E3F]/80 hover:bg-[#FDE6D6]"
                      )}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>

              {/* Right column — calendar */}
              <div className="p-2">
                <Calendar
                  mode="range"
                  selected={range}
                  onSelect={handleCalendarSelect}
                  numberOfMonths={1}
                  disabled={(date) => {
                    if (minD && date < minD) return true;
                    return false;
                  }}
                />
              </div>
            </div>

            {/* Footer — Cancel + Apply + Clear */}
            <div className="flex items-center justify-between gap-2 border-t border-slate-100 p-2">
              <button
                type="button"
                onClick={handleClear}
                className="rounded-lg px-2.5 py-1 text-[11px] font-semibold text-slate-500 transition hover:bg-slate-50 hover:text-red-600"
              >
                Clear
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleCancel}
                  className="rounded-lg bg-[#FDE6D6] px-3 py-1 text-[11px] font-semibold text-[#8B1E3F] transition hover:bg-[#FBD5BD]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleApply}
                  className="rounded-lg bg-[#8B1E3F] px-3 py-1 text-[11px] font-bold text-white shadow-sm transition hover:bg-[#7A1A37]"
                >
                  Apply
                </button>
              </div>
            </div>
          </PopoverContent>
        </Popover>
      </div>
      {(dateFrom || dateTo) && activePreset !== "overall" && (
        <button
          type="button"
          onClick={handleResetToOverall}
          className="flex h-8 items-center rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-500 transition hover:bg-slate-50 hover:text-red-600"
          title="Reset to Overall"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

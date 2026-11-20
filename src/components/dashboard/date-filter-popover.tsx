"use client";

import { useState } from "react";
import { ChevronDown, Calendar as CalendarIcon } from "lucide-react";
import { format, subDays, parseISO, isValid } from "date-fns";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";

type Preset = "overall" | "today" | "yesterday" | "last7" | "last30" | "custom";

const PRESETS: { key: Preset; label: string }[] = [
  { key: "overall", label: "Overall" },
  { key: "today", label: "Today" },
  { key: "yesterday", label: "Yesterday" },
  { key: "last7", label: "Last 7 Days" },
  { key: "last30", label: "Last 30 Days" },
  { key: "custom", label: "Custom" },
];

interface Props {
  selectedDate: string;
  defaultDate: string;
  minDate: string;
  maxDate: string;
  onChange: (date: string) => void;
}

function safeParse(s: string): Date | undefined {
  if (!s) return undefined;
  const d = parseISO(s);
  return isValid(d) ? d : undefined;
}

/**
 * Determine which preset matches a given selected date.
 * "Today" / "Yesterday" / "Last 7 / 30" are relative to the REAL current date
 * (not the data's defaultDate) so entries added today are visible.
 */
function detectPreset(
  date: string,
  defaultDate: string,
  maxDate: string
): Preset {
  if (!date) return "today";
  const realToday = format(new Date(), "yyyy-MM-dd");
  if (date === realToday) return "today";
  if (date === maxDate) return "overall";
  const today = safeParse(realToday);
  const sel = safeParse(date);
  if (today && sel) {
    const diff = Math.round(
      (today.getTime() - sel.getTime()) / (1000 * 60 * 60 * 24)
    );
    if (diff === 1) return "yesterday";
    if (diff === 6) return "last7";
    if (diff === 29) return "last30";
  }
  return "custom";
}

function triggerLabel(
  date: string,
  defaultDate: string,
  maxDate: string
): string {
  const preset = detectPreset(date, defaultDate, maxDate);
  if (preset !== "custom") {
    return PRESETS.find((p) => p.key === preset)?.label || "Custom";
  }
  const d = safeParse(date);
  return d ? format(d, "dd MMM yyyy") : "Custom";
}

export function DateFilterPopover({
  selectedDate,
  defaultDate,
  minDate,
  maxDate,
  onChange,
}: Props) {
  const [open, setOpen] = useState(false);
  const [pendingDate, setPendingDate] = useState<Date | undefined>(
    safeParse(selectedDate)
  );
  const [pendingPreset, setPendingPreset] = useState<Preset>(
    detectPreset(selectedDate, defaultDate, maxDate)
  );

  // Sync pending state when selectedDate changes externally (React-recommended
  // "adjust state during render" pattern — avoids useEffect+setState lint).
  const [lastSyncedDate, setLastSyncedDate] = useState(selectedDate);
  if (selectedDate !== lastSyncedDate) {
    setLastSyncedDate(selectedDate);
    setPendingDate(safeParse(selectedDate));
    setPendingPreset(detectPreset(selectedDate, defaultDate, maxDate));
  }

  const handlePresetClick = (preset: Preset) => {
    setPendingPreset(preset);
    const realToday = new Date();
    const max = safeParse(maxDate);
    switch (preset) {
      case "overall":
        if (max) setPendingDate(max);
        break;
      case "today":
        setPendingDate(realToday);
        break;
      case "yesterday":
        setPendingDate(subDays(realToday, 1));
        break;
      case "last7":
        setPendingDate(subDays(realToday, 6));
        break;
      case "last30":
        setPendingDate(subDays(realToday, 29));
        break;
      case "custom":
        // keep current pendingDate; user will pick from calendar
        break;
    }
  };

  const handleApply = () => {
    if (pendingDate) {
      onChange(format(pendingDate, "yyyy-MM-dd"));
    }
    setOpen(false);
  };

  const handleCancel = () => {
    setPendingDate(safeParse(selectedDate));
    setPendingPreset(detectPreset(selectedDate, defaultDate, maxDate));
    setOpen(false);
  };

  const minD = safeParse(minDate);
  const maxD = safeParse(maxDate);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-[#8B1E3F]/40 hover:bg-slate-50"
        >
          <CalendarIcon className="h-3.5 w-3.5 text-[#8B1E3F]" />
          <span className="whitespace-nowrap">
            Date Filter: {triggerLabel(selectedDate, defaultDate, maxDate)}
          </span>
          <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        className="w-auto border-slate-200 p-0 shadow-lg"
        align="end"
        sideOffset={4}
      >
        <div className="flex">
          {/* Left column - presets */}
          <div className="flex w-[130px] flex-col gap-1 border-r border-slate-100 bg-[#FDF6EE]/40 p-2">
            {PRESETS.map((p) => {
              const isActive = pendingPreset === p.key;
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

          {/* Right column - calendar */}
          <div className="p-2">
            <Calendar
              mode="single"
              selected={pendingDate}
              onSelect={(d) => {
                if (d) {
                  setPendingDate(d);
                  setPendingPreset("custom");
                }
              }}
              month={pendingDate}
              disabled={(date) => {
                // Disable dates before the min date only.
                // Future dates are allowed in the summary module so users can
                // project/plan ahead.
                if (minD && date < minD) return true;
                return false;
              }}
              className="rounded-md"
              classNames={{
                day: cn(
                  "relative w-full h-full p-0 text-center aspect-square select-none h-8 w-8"
                ),
              }}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-2 border-t border-slate-100 bg-white p-2">
          <button
            type="button"
            onClick={handleCancel}
            className="rounded-lg bg-[#FDE6D6] px-3 py-1.5 text-[11px] font-semibold text-[#8B1E3F] transition hover:bg-[#FBD5BD]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleApply}
            className="rounded-lg bg-[#8B1E3F] px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition hover:bg-[#7A1A37]"
          >
            Apply
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

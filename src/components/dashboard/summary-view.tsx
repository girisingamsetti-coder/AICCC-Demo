"use client";

import { useMemo, useState } from "react";
import type { Project, EntryLogRow, ComputedSummary } from "@/lib/types";
import { computeSummary } from "@/lib/compute-summary";
import { SummaryAnalytics } from "@/components/dashboard/summary-analytics";
import { SummaryTable } from "@/components/dashboard/summary-table";

interface Props {
  projects: Project[];
  entries: EntryLogRow[];
  defaultDate: string;
  minDate: string;
  maxDate: string;
  loading: boolean;
  dateFrom?: string;
  dateTo?: string;
  onDateFromChange?: (date: string) => void;
  onDateToChange?: (date: string) => void;
}

export function SummaryView({
  projects,
  entries,
  minDate,
  maxDate,
  loading,
  dateFrom: controlledFrom,
  dateTo: controlledTo,
  onDateFromChange,
  onDateToChange,
}: Props) {
  const [internalFrom, setInternalFrom] = useState<string | null>(null);
  const [internalTo, setInternalTo] = useState<string | null>(null);
  const dateFrom = controlledFrom ?? internalFrom ?? minDate;
  const dateTo = controlledTo ?? internalTo ?? maxDate;
  const setDateFrom = (d: string) => {
    if (onDateFromChange) onDateFromChange(d);
    else setInternalFrom(d);
  };
  const setDateTo = (d: string) => {
    if (onDateToChange) onDateToChange(d);
    else setInternalTo(d);
  };

  // Overall dashboard summary using ALL data (minDate..maxDate across all entries & projects)
  const overallSummary: ComputedSummary | null = useMemo(() => {
    if (!projects.length) return null;
    return computeSummary(projects, entries, minDate, maxDate);
  }, [projects, entries, minDate, maxDate]);

  // Compute summary for the Summary table's selected date range
  const computed: ComputedSummary | null = useMemo(() => {
    if (!projects.length) return null;
    return computeSummary(projects, entries, dateFrom, dateTo);
  }, [projects, entries, dateFrom, dateTo]);

  return (
    <div className="flex flex-col gap-4 pb-4">
      {/* Above Summary Table: Custom analytics dashboard using all data */}
      <SummaryAnalytics
        projects={projects}
        entries={entries}
        overallSummary={overallSummary}
        minDate={minDate}
        maxDate={maxDate}
        loading={loading}
      />

      {/* Search/Filter bar + Summary table */}
      <SummaryTable
        projects={projects}
        entries={entries}
        computed={computed}
        dateFrom={dateFrom}
        dateTo={dateTo}
        minDate={minDate}
        maxDate={maxDate}
        onDateFromChange={setDateFrom}
        onDateToChange={setDateTo}
        loading={loading}
        tableCardClassName="max-h-[540px]"
      />
    </div>
  );
}

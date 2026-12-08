"use client";

import { useMemo, useState } from "react";
import type { Project, EntryLogRow } from "@/lib/types";
import type { MenuKey } from "@/components/dashboard/module-tabs";
import { computeSummary } from "@/lib/compute-summary";
import { DashboardOverview } from "@/components/dashboard/dashboard-overview";
import { SummaryTable } from "@/components/dashboard/summary-table";
import { EntryLogView } from "@/components/dashboard/entrylog-view";

interface Props {
  projects: Project[];
  entries: EntryLogRow[];
  rawServerEntries: EntryLogRow[];
  entryLogHeaders: string[];
  localEntries: EntryLogRow[];
  setLocalEntries: React.Dispatch<React.SetStateAction<EntryLogRow[]>>;
  deletedServerIdx: Set<number>;
  setDeletedServerIdx: React.Dispatch<React.SetStateAction<Set<number>>>;
  entryLogPage?: number;
  onEntryLogPageChange?: (page: number) => void;
  entryLogPageSize?: number;
  onEntryLogPageSizeChange?: (size: number) => void;
  minDate: string;
  maxDate: string;
  loading: boolean;
  dateFrom?: string;
  dateTo?: string;
  onDateFromChange?: (date: string) => void;
  onDateToChange?: (date: string) => void;
  onNavigate?: (tab: MenuKey) => void;
}

function getEffectiveDate(e: EntryLogRow): string {
  return e["Action Date"] || e["Created Date"] || "";
}

export function DashboardView({
  projects,
  entries,
  rawServerEntries,
  entryLogHeaders,
  localEntries,
  setLocalEntries,
  deletedServerIdx,
  setDeletedServerIdx,
  entryLogPage,
  onEntryLogPageChange,
  entryLogPageSize,
  onEntryLogPageSizeChange,
  minDate,
  maxDate,
  loading,
  dateFrom: controlledFrom,
  dateTo: controlledTo,
  onDateFromChange,
  onDateToChange,
}: Props) {
  const [internalFrom, setInternalFrom] = useState("");
  const [internalTo, setInternalTo] = useState("");

  // Default to full available range ("Overall") so charts and table populate immediately
  const dateFrom = controlledFrom || internalFrom || minDate;
  const dateTo = controlledTo || internalTo || maxDate;

  const setDateFrom = (d: string) => {
    if (onDateFromChange) onDateFromChange(d);
    else setInternalFrom(d);
  };
  const setDateTo = (d: string) => {
    if (onDateToChange) onDateToChange(d);
    else setInternalTo(d);
  };

  // Filter Daily Entry Log rows by active date range
  const filteredEntries = useMemo(() => {
    return entries.filter((e) => {
      const d = getEffectiveDate(e);
      if (!d) return false;
      if (dateFrom && d < dateFrom) return false;
      if (dateTo && d > dateTo) return false;
      return true;
    });
  }, [entries, dateFrom, dateTo]);

  // Compute Summary totals & project rows using shared computeSummary logic
  const summary = useMemo(() => {
    if (!projects.length) return null;
    return computeSummary(projects, entries, dateFrom, dateTo);
  }, [projects, entries, dateFrom, dateTo]);

  return (
    <div className="flex flex-col gap-3.5 pb-4">
      {/* Row 1 & 2: 5 Donut KPI Cards + 4 Horizontal Pill-Bar Cards */}
      <DashboardOverview
        projects={projects}
        entries={filteredEntries}
        summary={summary}
        loading={loading}
      />

      {/* Row 3: Summary Page Table */}
      <SummaryTable
        projects={projects}
        entries={entries}
        computed={summary}
        dateFrom={dateFrom}
        dateTo={dateTo}
        minDate={minDate}
        maxDate={maxDate}
        onDateFromChange={setDateFrom}
        onDateToChange={setDateTo}
        loading={loading}
        tableCardClassName="max-h-[540px]"
      />

      {/* Row 4: Daily Entry Log Table */}
      <EntryLogView
        headers={entryLogHeaders}
        entries={rawServerEntries}
        projects={projects}
        loading={loading}
        localEntries={localEntries}
        setLocalEntries={setLocalEntries}
        deletedServerIdx={deletedServerIdx}
        setDeletedServerIdx={setDeletedServerIdx}
        currentPage={entryLogPage}
        onPageChange={onEntryLogPageChange}
        pageSize={entryLogPageSize}
        onPageSizeChange={onEntryLogPageSizeChange}
        showStatCards={false}
        tableCardClassName="max-h-[560px]"
      />
    </div>
  );
}

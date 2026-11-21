"use client";

import { useEffect, useMemo, useState } from "react";
import { SiteHeader } from "@/components/dashboard/site-header";
import { ModuleTabs, type MenuKey } from "@/components/dashboard/module-tabs";
import { EmptyView } from "@/components/dashboard/empty-view";
import { SummaryView } from "@/components/dashboard/summary-view";
import { EntryLogView } from "@/components/dashboard/entrylog-view";
import { LoginScreen } from "@/components/dashboard/login-screen";
import type { ExcelData, EntryLogRow } from "@/lib/types";

export default function Home() {
  const [active, setActive] = useState<MenuKey>("dashboard");
  const [data, setData] = useState<ExcelData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Login state — when null, show login screen; when set, show app
  const [loggedInUser, setLoggedInUser] = useState<string | null>(null);
  // Lifted state — persists across tab switches so locally-added entries
  // and deletions are not lost when the user navigates to Summary and back.
  const [localEntries, setLocalEntries] = useState<EntryLogRow[]>([]);
  const [deletedServerIdx, setDeletedServerIdx] = useState<Set<number>>(
    new Set()
  );
  // Lifted UI state — date range filter (Summary) and pagination (Entry Log)
  // persist across tab switches instead of resetting on remount.
  const [summaryDateFrom, setSummaryDateFrom] = useState("");
  const [summaryDateTo, setSummaryDateTo] = useState("");
  const [entryLogPage, setEntryLogPage] = useState(1);
  const [entryLogPageSize, setEntryLogPageSize] = useState(20);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        const res = await fetch("/api/excel-data");
        if (!res.ok) throw new Error("Failed to load data");
        const json = await res.json();
        if (mounted && json.success) {
          setData(json.data);
        } else if (mounted) {
          setError(json.error || "Unknown error");
        }
      } catch (e) {
        if (mounted) setError(e instanceof Error ? e.message : "Unknown error");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Combine server entries (excluding deleted) + locally added entries
  // so both the Summary and Daily Entry Log reflect the same data.
  const combinedEntries: EntryLogRow[] = useMemo(() => {
    if (!data) return localEntries;
    const keptServer = data.entries.filter(
      (_, idx) => !deletedServerIdx.has(idx)
    );
    return [...localEntries, ...keptServer];
  }, [data, localEntries, deletedServerIdx]);

  // Recalculate the date range to include locally added entries
  // so the Summary's date filter can cover them.
  const effectiveDateRange = useMemo(() => {
    const dates: string[] = [];
    for (const e of combinedEntries) {
      if (e["Created Date"]) dates.push(e["Created Date"]);
      if (e["Action Date"]) dates.push(e["Action Date"]);
    }
    dates.sort();
    const min = dates[0] || data?.minDate || "";
    const max = dates[dates.length - 1] || data?.maxDate || "";
    return { min, max };
  }, [combinedEntries, data]);

  // Use real today as the default selected date so entries added today
  // are immediately visible in the Summary without manual date changes.
  const todayStr = new Date().toISOString().slice(0, 10);

  // Show login screen when not logged in
  if (!loggedInUser) {
    return (
      <LoginScreen onLogin={() => setLoggedInUser("User 1")} />
    );
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#F7F8FA]">
      {/* Header */}
      <div className="shrink-0">
        <SiteHeader
          loggedInUser={loggedInUser}
          onLogin={() => setLoggedInUser("User 1")}
          onLogout={() => setLoggedInUser(null)}
        />
      </div>

      {/* Horizontal module tabs */}
      <div className="shrink-0">
        <ModuleTabs active={active} onSelect={setActive} />
      </div>

      {/* Main content */}
      <main className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {/* Content area - dashboard is empty,
            summary & entry log use internal scroll (overflow hidden) */}
        <div
          className={
            active === "dashboard"
              ? "min-h-0 flex-1 overflow-y-auto p-4 sm:p-6"
              : "min-h-0 flex-1 overflow-hidden p-4 sm:p-6"
          }
        >
          {error ? (
            <div className="grid min-h-[300px] place-items-center rounded-xl border border-red-200 bg-red-50 p-8 text-center">
              <div>
                <p className="text-sm font-semibold text-red-700">
                  Failed to load data
                </p>
                <p className="mt-1 text-xs text-red-500">{error}</p>
              </div>
            </div>
          ) : active === "dashboard" ? (
            <EmptyView />
          ) : active === "summary" ? (
            data ? (
              <SummaryView
                key="summary-loaded"
                projects={data.projects}
                entries={combinedEntries}
                defaultDate={todayStr}
                minDate={effectiveDateRange.min || data.minDate}
                maxDate={effectiveDateRange.max || data.maxDate}
                loading={loading}
                dateFrom={summaryDateFrom}
                dateTo={summaryDateTo}
                onDateFromChange={setSummaryDateFrom}
                onDateToChange={setSummaryDateTo}
              />
            ) : (
              <SummaryView
                projects={[]}
                entries={[]}
                defaultDate=""
                minDate=""
                maxDate=""
                loading={loading}
              />
            )
          ) : data ? (
            <EntryLogView
              headers={data.entryLogHeaders}
              entries={data.entries}
              projects={data.projects}
              loading={loading}
              localEntries={localEntries}
              setLocalEntries={setLocalEntries}
              deletedServerIdx={deletedServerIdx}
              setDeletedServerIdx={setDeletedServerIdx}
              currentPage={entryLogPage}
              onPageChange={setEntryLogPage}
              pageSize={entryLogPageSize}
              onPageSizeChange={setEntryLogPageSize}
            />
          ) : (
            <EntryLogView
              headers={[]}
              entries={[]}
              projects={[]}
              loading={loading}
              localEntries={localEntries}
              setLocalEntries={setLocalEntries}
              deletedServerIdx={deletedServerIdx}
              setDeletedServerIdx={setDeletedServerIdx}
              currentPage={entryLogPage}
              onPageChange={setEntryLogPage}
              pageSize={entryLogPageSize}
              onPageSizeChange={setEntryLogPageSize}
            />
          )}
        </div>
      </main>
    </div>
  );
}

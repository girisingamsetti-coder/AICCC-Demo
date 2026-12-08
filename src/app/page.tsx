"use client";

import { useEffect, useMemo, useState } from "react";
import { Clock } from "lucide-react";
import { SiteHeader } from "@/components/dashboard/site-header";
import { ModuleTabs, type MenuKey } from "@/components/dashboard/module-tabs";
import { SidebarNav, SIDEBAR_ITEMS } from "@/components/dashboard/sidebar-nav";
import { DashboardView } from "@/components/dashboard/dashboard-view";
import { SummaryView } from "@/components/dashboard/summary-view";
import { EntryLogView } from "@/components/dashboard/entrylog-view";
import { RfiChecklistView } from "@/components/dashboard/rfi-checklist-view";
import { LoginScreen } from "@/components/dashboard/login-screen";
import type { ExcelData, EntryLogRow } from "@/lib/types";

export default function Home() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeSidebarId, setActiveSidebarId] = useState("ens-dashboard");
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
  const [dashboardDateFrom, setDashboardDateFrom] = useState("");
  const [dashboardDateTo, setDashboardDateTo] = useState("");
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
          setDashboardDateFrom((prev) => prev || json.data.minDate || "");
          setDashboardDateTo((prev) => prev || json.data.maxDate || "");
          setSummaryDateFrom((prev) => prev || json.data.minDate || "");
          setSummaryDateTo((prev) => prev || json.data.maxDate || "");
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

  function handleSidebarSelect(itemId: string) {
    setActiveSidebarId(itemId);
  }

  function handleModuleTabSelect(tab: MenuKey) {
    setActive(tab);
    setActiveSidebarId("ens-dashboard");
  }

  const isEsDashboard = activeSidebarId === "ens-dashboard";
  const isEsRfi = activeSidebarId === "ens-rfi";

  const selectedModuleLabel = useMemo(() => {
    function findLabel(
      items: typeof SIDEBAR_ITEMS,
      trail: string[] = []
    ): string | null {
      for (const item of items) {
        const nextTrail = [...trail, item.label];
        if (item.id === activeSidebarId) return nextTrail.join(" — ");
        if (item.children) {
          const nested = findLabel(item.children, nextTrail);
          if (nested) return nested;
        }
      }
      return null;
    }
    return findLabel(SIDEBAR_ITEMS) ?? "Module";
  }, [activeSidebarId]);

  // Show login screen when not logged in
  if (!loggedInUser) {
    return (
      <LoginScreen onLogin={(userName) => setLoggedInUser(userName)} />
    );
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#F7F8FA]">
      {/* Header */}
      <div className="shrink-0">
        <SiteHeader
          loggedInUser={loggedInUser}
          onLogin={() => {}}
          onLogout={() => setLoggedInUser(null)}
          onToggleSidebar={() => setSidebarOpen((o) => !o)}
        />
      </div>

      {/* Body: Left Sidebar + Right Workspace */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <SidebarNav
          open={sidebarOpen}
          onExpand={() => setSidebarOpen(true)}
          onCloseMobile={() => setSidebarOpen(false)}
          activeItemId={activeSidebarId}
          onSelectItem={handleSidebarSelect}
        />

        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          {/* Horizontal module tabs (shown ONLY in E&S Dashboard menu) */}
          {isEsDashboard && (
            <div className="shrink-0">
              <ModuleTabs active={active} onSelect={handleModuleTabSelect} />
            </div>
          )}

          {/* Main content */}
          <main className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <div
              className={
                isEsRfi
                  ? "min-h-0 flex-1 overflow-y-auto bg-[#FDF6F4] p-4 sm:p-5"
                  : isEsDashboard &&
                      (active === "dashboard" || active === "summary")
                    ? "min-h-0 flex-1 overflow-y-auto bg-[#F1F4F7] p-4 sm:p-5"
                    : isEsDashboard
                      ? "min-h-0 flex-1 overflow-hidden p-4 sm:p-6"
                      : "min-h-0 flex-1 overflow-y-auto bg-[#F1F4F7] p-4 sm:p-6"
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
              ) : isEsRfi ? (
                <RfiChecklistView />
              ) : !isEsDashboard ? (
                <div className="grid min-h-[420px] place-items-center rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
                  <div className="max-w-md">
                    <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-[#FDF0F2] text-[#8B1E3F]">
                      <Clock className="h-6 w-6" />
                    </div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#8B1E3F]">
                      {selectedModuleLabel}
                    </p>
                    <h2 className="mt-1 font-[family-name:var(--font-playfair)] text-2xl font-bold text-slate-800">
                      Coming Soon
                    </h2>
                    <p className="mt-2 text-xs text-slate-500">
                      This section is currently under development and will be
                      available soon.
                    </p>
                    <button
                      type="button"
                      onClick={() => handleSidebarSelect("ens-dashboard")}
                      className="mt-5 inline-flex items-center rounded-lg bg-[#8B1E3F] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#7A1A37]"
                    >
                      Go to E&amp;S Dashboard
                    </button>
                  </div>
                </div>
              ) : active === "dashboard" ? (
                <DashboardView
                  projects={data?.projects ?? []}
                  entries={combinedEntries}
                  rawServerEntries={data?.entries ?? []}
                  entryLogHeaders={data?.entryLogHeaders ?? []}
                  localEntries={localEntries}
                  setLocalEntries={setLocalEntries}
                  deletedServerIdx={deletedServerIdx}
                  setDeletedServerIdx={setDeletedServerIdx}
                  entryLogPage={entryLogPage}
                  onEntryLogPageChange={setEntryLogPage}
                  entryLogPageSize={entryLogPageSize}
                  onEntryLogPageSizeChange={setEntryLogPageSize}
                  minDate={effectiveDateRange.min || data?.minDate || ""}
                  maxDate={effectiveDateRange.max || data?.maxDate || ""}
                  loading={loading}
                  dateFrom={dashboardDateFrom}
                  dateTo={dashboardDateTo}
                  onDateFromChange={setDashboardDateFrom}
                  onDateToChange={setDashboardDateTo}
                  onNavigate={handleModuleTabSelect}
                />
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
      </div>
    </div>
  );
}

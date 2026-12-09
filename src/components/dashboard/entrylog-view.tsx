"use client";

import { useMemo, useState } from "react";
import {
  Search,
  FileCheck2,
  AlertTriangle,
  ListChecks,
  Download,
  Plus,
  ChevronDown,
  X,
  Save,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Filter,
  CalendarDays,
  Clock,
  Hash,
  Check,
} from "lucide-react";
import type { EntryLogRow, Project } from "@/lib/types";
import { exportToExcel } from "@/lib/export-excel";
import {
  monthLabelToTimestamp,
  sortRows,
  toggleSortState,
  type SortState,
} from "@/lib/table-sort";
import { SortIcon } from "@/components/dashboard/sort-icon";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

interface Props {
  headers: string[];
  entries: EntryLogRow[];
  projects?: Project[];
  loading: boolean;
  // Lifted state (persisted across tab switches)
  localEntries: EntryLogRow[];
  setLocalEntries: React.Dispatch<React.SetStateAction<EntryLogRow[]>>;
  deletedServerIdx: Set<number>;
  setDeletedServerIdx: React.Dispatch<React.SetStateAction<Set<number>>>;
  // Lifted pagination state (persisted across tab switches)
  currentPage?: number;
  onPageChange?: (page: number) => void;
  pageSize?: number;
  onPageSizeChange?: (size: number) => void;
  // Optional embedding controls (e.g. inside Dashboard)
  showStatCards?: boolean;
  tableCardClassName?: string;
  // Optional preset filters when opened from an E&S form submenu item
  initialColumnFilters?: Record<string, string>;
}

// Columns that should have filter dropdowns (all except Remarks)
const FILTERABLE_COLUMNS = [
  "Project Name",
  "Category",
  "Sub-Category / Form Title",
  "Form ID",
  "Reporting Month",
  "Created Date",
  "Action Date",
  "Action Level",
  "Action (Approved / Rejected)",
  "Current Level Status",
  "Issues Raised",
];

// Human-friendly labels for the filter drawer
const FILTER_LABELS: Record<string, string> = {
  "Project Name": "Project Name",
  Category: "Category",
  "Sub-Category / Form Title": "Sub-Category / Form Title",
  "Form ID": "Form ID",
  "Reporting Month": "Reporting Month",
  "Created Date": "Created Date",
  "Action Date": "Action Date",
  "Action Level": "Action Level",
  "Action (Approved / Rejected)": "Action (Approved / Rejected)",
  "Current Level Status": "Current Level Status",
  "Issues Raised": "Issues Raised",
};

// "All" option text per column — more descriptive than just "All"
const ALL_LABELS: Record<string, string> = {
  "Project Name": "All Projects",
  Category: "All Categories",
  "Sub-Category / Form Title": "All Forms",
  "Form ID": "All Form IDs",
  "Reporting Month": "All Months",
  "Action Level": "All Levels",
  "Action (Approved / Rejected)": "All Actions",
  "Current Level Status": "All Statuses",
  "Issues Raised": "All Issues",
};

// Columns that use a number input instead of a searchable list
const NUMBER_COLUMNS = ["Issues Raised"];

/**
 * Compute "Current Level Status" from Action Level + Action.
 */
function getCurrentLevelStatus(
  actionLevel: string,
  action: string
): string {
  const level = actionLevel || "";
  const act = (action || "").toLowerCase();
  const isLevel1 = level === "Level 1";
  const isLevel2 = level === "Level 2";
  const isLevel3 = level === "Level 3";

  if (act.includes("submitted")) {
    if (isLevel1) return "PMC";
    if (isLevel2) return "PGMC";
    if (isLevel3) return "APCRDA";
  }
  if (act.includes("approved")) {
    if (isLevel1) return "PGMC";
    if (isLevel2) return "APCRDA";
    if (isLevel3) return "APCRDA";
  }
  if (act.includes("rejected")) {
    if (isLevel1) return "PMC";
    if (isLevel2) return "PMC";
    if (isLevel3) return "PMC";
  }
  return "-";
}

// Columns displayed in the table
const DISPLAY_COLUMNS = [
  "S.No",
  "Project Name",
  "Category",
  "Sub-Category / Form Title",
  "Form ID",
  "Reporting Month",
  "Created Date",
  "Action Date",
  "Action Level",
  "Action (Approved / Rejected)",
  "Current Level Status",
  "Issues Raised",
  "Remarks",
  "Delete",
];

export function EntryLogView({
  headers,
  entries,
  projects = [],
  loading,
  localEntries,
  setLocalEntries,
  deletedServerIdx,
  setDeletedServerIdx,
  currentPage: controlledPage,
  onPageChange,
  pageSize: controlledPageSize,
  onPageSizeChange,
  showStatCards = true,
  tableCardClassName,
  initialColumnFilters,
}: Props) {
  const [query, setQuery] = useState("");
  const [columnFilters, setColumnFilters] = useState<Record<string, string>>(
    () => initialColumnFilters ?? {}
  );
  // Pending filters inside the drawer (applied only on "Apply Filters")
  const [pendingFilters, setPendingFilters] = useState<Record<string, string>>(
    {}
  );
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [sort, setSort] = useState<SortState<string>>({
    key: null,
    dir: "asc",
  });
  // Controlled pagination (from parent) or internal fallback
  const [internalPage, setInternalPage] = useState(1);
  const [internalPageSize, setInternalPageSize] = useState(20);
  const currentPage = controlledPage ?? internalPage;
  const setCurrentPage = (p: number) => {
    if (onPageChange) onPageChange(p);
    else setInternalPage(p);
  };
  const pageSize = controlledPageSize ?? internalPageSize;
  const setPageSize = (s: number) => {
    if (onPageSizeChange) onPageSizeChange(s);
    else setInternalPageSize(s);
  };

  // Combine server entries (excluding deleted) + locally added entries
  const allEntries = useMemo(() => {
    const keptServer = entries
      .map((e, idx) => ({ entry: e, serverIdx: idx }))
      .filter((x) => !deletedServerIdx.has(x.serverIdx))
      .map((x) => ({ ...x.entry, _uid: `s${x.serverIdx}` }));
    const local = localEntries.map((e, idx) => ({
      ...e,
      _uid: `l${idx}`,
    }));
    return [...local, ...keptServer].map((e, idx) => ({
      ...e,
      "S.No": String(idx + 1),
      "Current Level Status": getCurrentLevelStatus(
        e["Action Level"],
        e["Action (Approved / Rejected)"]
      ),
    }));
  }, [localEntries, entries, deletedServerIdx]);

  function handleDeleteEntry(uid: string) {
    if (uid.startsWith("l")) {
      const localIdx = parseInt(uid.slice(1), 10);
      setLocalEntries((prev) => prev.filter((_, i) => i !== localIdx));
    } else if (uid.startsWith("s")) {
      const serverIdx = parseInt(uid.slice(1), 10);
      setDeletedServerIdx((prev) => {
        const next = new Set(prev);
        next.add(serverIdx);
        return next;
      });
    }
  }

  // Known option lists for columns that have a fixed set of values
  // (independent of whether entries exist yet).
  const KNOWN_OPTIONS: Record<string, string[]> = useMemo(() => {
    const months = [
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December",
    ];
    const now = new Date();
    const reportingMonths: string[] = [];
    for (let i = 0; i < 12; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      reportingMonths.push(`${months[d.getMonth()]} - ${d.getFullYear()}`);
    }

    return {
      "Project Name": Array.from(
        new Set(projects.map((p) => p.projectName).filter(Boolean))
      ).sort((a, b) => a.localeCompare(b)),
      Category: ["Environment", "OHS", "Social", "Road Safety"],
      "Sub-Category / Form Title": [
        "Environmental Compliance Monitoring Form",
        "OHS - MONITORING",
        "Gender",
        "Labour Law Compliance",
        "Skill Training and Employment",
        "Social Safeguard Compliance for MPR",
        "Road Safety",
      ],
      "Form ID": Array.from({ length: 100 }, (_, i) => `ID-${i + 1}`),
      "Reporting Month": reportingMonths,
      "Action Level": ["Level 1", "Level 2", "Level 3"],
      "Action (Approved / Rejected)": [
        "Submitted for approval",
        "Approved",
        "Rejected",
      ],
      "Current Level Status": ["PMC", "PGMC", "APCRDA"],
      // Created Date, Action Date, Issues Raised → derived from entries below
    };
  }, [projects]);

  // Build unique values per column: merge known options with any extra
  // values found in existing entries so the dropdowns always show a full
  // set of choices even when the table is empty.
  // For columns with KNOWN_OPTIONS, preserve the known order (don't re-sort).
  const uniqueValues = useMemo(() => {
    const map: Record<string, string[]> = {};
    for (const col of FILTERABLE_COLUMNS) {
      const known = KNOWN_OPTIONS[col] || [];
      const set = new Set<string>(known);
      // Add any values from existing entries (covers Created Date,
      // Action Date, Issues Raised, and any dynamically-added data)
      for (const e of allEntries) {
        const v = e[col];
        if (v && v.trim() !== "") set.add(v);
      }
      if (known.length > 0) {
        // Preserve known order, then append any extra entry-only values sorted
        const extras = Array.from(set).filter((v) => !known.includes(v)).sort();
        map[col] = [...known, ...extras];
      } else {
        // No known list — sort alphabetically (dates, issues raised, etc.)
        map[col] = Array.from(set).sort();
      }
    }
    return map;
  }, [allEntries, KNOWN_OPTIONS]);

  const filtered = useMemo(() => {
    return allEntries.filter((e) => {
      const q = query.toLowerCase();
      const matchesQuery =
        !q ||
        e["Project Name"].toLowerCase().includes(q) ||
        e["Category"].toLowerCase().includes(q) ||
        e["Sub-Category / Form Title"].toLowerCase().includes(q) ||
        e["Form ID"].toLowerCase().includes(q);
      for (const col of FILTERABLE_COLUMNS) {
        const f = columnFilters[col];
        if (f && f !== "all" && e[col] !== f) return false;
      }
      return matchesQuery;
    });
  }, [allEntries, query, columnFilters]);

  const sorted = useMemo(
    () =>
      sortRows(filtered, sort, {
        "S.No": (e) => parseInt(e["S.No"] || "0", 10) || 0,
        "Project Name": (e) => e["Project Name"],
        Category: (e) => e.Category,
        "Sub-Category / Form Title": (e) => e["Sub-Category / Form Title"],
        "Form ID": (e) => e["Form ID"],
        "Reporting Month": (e) => monthLabelToTimestamp(e["Reporting Month"]),
        "Created Date": (e) => e["Created Date"],
        "Action Date": (e) => e["Action Date"],
        "Action Level": (e) => e["Action Level"],
        "Action (Approved / Rejected)": (e) =>
          e["Action (Approved / Rejected)"],
        "Current Level Status": (e) => e["Current Level Status"],
        "Issues Raised": (e) => parseInt(e["Issues Raised"] || "0", 10) || 0,
        Remarks: (e) => e.Remarks,
      }),
    [filtered, sort]
  );

  const totalCount = sorted.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const endIdx = Math.min(startIdx + pageSize, totalCount);
  const pagedEntries = sorted.slice(startIdx, endIdx);

  const stats = useMemo(() => {
    const source = initialColumnFilters ? filtered : allEntries;
    const approved = source.filter((e) =>
      e["Action (Approved / Rejected)"].toLowerCase().includes("approved")
    ).length;
    const rejected = source.filter((e) =>
      e["Action (Approved / Rejected)"].toLowerCase().includes("rejected")
    ).length;
    const submitted = source.filter((e) =>
      e["Action (Approved / Rejected)"].toLowerCase().includes("submitted")
    ).length;
    return { total: source.length, approved, rejected, submitted };
  }, [allEntries, filtered, initialColumnFilters]);

  // Count active filters for badge
  const activeFilterCount = Object.values(columnFilters).filter(
    (v) => v && v !== "all"
  ).length;

  function handleAddEntry(newEntry: EntryLogRow) {
    setLocalEntries((prev) => [newEntry, ...prev]);
    setShowAddForm(false);
    setCurrentPage(1);
  }

  // Open the filters drawer — sync pending with active filters
  function openFilters() {
    setPendingFilters({ ...columnFilters });
    setFiltersOpen(true);
  }

  function applyFilters() {
    setColumnFilters({ ...pendingFilters });
    setFiltersOpen(false);
    setCurrentPage(1);
  }

  function clearAllFilters() {
    // Reset to defaults: number columns default to "0", others to "all"
    const reset: Record<string, string> = {};
    for (const col of FILTERABLE_COLUMNS) {
      if (NUMBER_COLUMNS.includes(col)) {
        reset[col] = "0";
      } else {
        reset[col] = "all";
      }
    }
    setPendingFilters(reset);
    setColumnFilters(reset);
    setFiltersOpen(false);
    setCurrentPage(1);
  }

  function setPendingFilter(col: string, value: string) {
    setPendingFilters((prev) => ({ ...prev, [col]: value }));
  }

  return (
    <div className={cn("flex flex-col", showStatCards ? "h-full gap-4" : "gap-3")}>
      {/* Stat cards (or compact heading when embedded) + search + Filters + Add New Data + Export */}
      <div className="shrink-0 rounded-xl border border-slate-200 bg-white p-1.5 shadow-sm">
        <div
          className={cn(
            "flex flex-wrap items-stretch gap-2",
            !showStatCards && "items-center justify-between px-1.5 py-0.5"
          )}
          style={{ minHeight: "40px" }}
        >
          {showStatCards ? (
            /* Stat cards */
            <div className="grid min-w-0 flex-1 grid-cols-2 gap-3 sm:grid-cols-4">
              <MiniStatCard
                label="Total Entries"
                value={stats.total}
                icon={<ListChecks className="h-4 w-4" />}
                tone="maroon"
              />
              <MiniStatCard
                label="Approved"
                value={stats.approved}
                icon={<FileCheck2 className="h-4 w-4" />}
                tone="green"
              />
              <MiniStatCard
                label="Rejected"
                value={stats.rejected}
                icon={<AlertTriangle className="h-4 w-4" />}
                tone="amber"
              />
              <MiniStatCard
                label="Submitted"
                value={stats.submitted}
                icon={<Clock className="h-4 w-4" />}
                tone="blue"
              />
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-[#8B1E3F]">
                Daily Entry Log
              </h3>
              <span className="rounded-full bg-[#FDF0F2] px-2.5 py-0.5 text-[11px] font-bold tabular-nums text-[#8B1E3F]">
                {totalCount}
              </span>
            </div>
          )}
          {/* Search + Filters + Add New Data + Export */}
          <div
            className="flex shrink-0 flex-wrap items-stretch gap-2"
            style={!showStatCards ? { minHeight: "34px" } : undefined}
          >
            {/* Search */}
            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search..."
                className="h-full w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm outline-none transition focus:border-[#8B1E3F] focus:bg-white focus:ring-2 focus:ring-[#8B1E3F]/10"
              />
            </div>
            {/* Filters button */}
            <button
              onClick={openFilters}
              className={cn(
                "relative flex h-full items-center gap-1.5 rounded-lg px-3 text-xs font-semibold shadow-sm transition",
                activeFilterCount > 0
                  ? "bg-[#8B1E3F] text-white hover:bg-[#7A1A37]"
                  : "bg-[#8B1E3F] text-white hover:bg-[#7A1A37]"
              )}
            >
              <Filter className="h-3.5 w-3.5" />
              Filters
              {activeFilterCount > 0 && (
                <span className="ml-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-white px-1 text-[9px] font-bold text-[#8B1E3F]">
                  {activeFilterCount}
                </span>
              )}
            </button>
            {/* Add New Data */}
            <button
              onClick={() => setShowAddForm(true)}
              className="flex h-full items-center gap-1.5 rounded-lg bg-[#8B1E3F] px-3 text-xs font-semibold text-white shadow-sm transition hover:bg-[#7A1A37]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add New Data
            </button>
            {/* Export */}
            <button
              onClick={() => {
                const exportHeaders = [
                  "S.No",
                  "Project Name",
                  "Category",
                  "Sub-Category / Form Title",
                  "Form ID",
                  "Reporting Month",
                  "Created Date",
                  "Action Date",
                  "Action Level",
                  "Action (Approved / Rejected)",
                  "Current Level Status",
                  "Issues Raised",
                  "Remarks",
                ];
                const excelRows = sorted.map((e) => ({
                  "S.No": e["S.No"],
                  "Project Name": e["Project Name"],
                  Category: e["Category"],
                  "Sub-Category / Form Title": e["Sub-Category / Form Title"],
                  "Form ID": e["Form ID"],
                  "Reporting Month": e["Reporting Month"],
                  "Created Date": e["Created Date"],
                  "Action Date": e["Action Date"],
                  "Action Level": e["Action Level"],
                  "Action (Approved / Rejected)": e["Action (Approved / Rejected)"],
                  "Current Level Status": e["Current Level Status"],
                  "Issues Raised": e["Issues Raised"],
                  Remarks: e["Remarks"],
                }));
                void exportToExcel(
                  excelRows,
                  "Daily_Entry_Log",
                  "Entry Log",
                  exportHeaders
                );
              }}
              className="flex h-full items-center gap-1.5 rounded-lg border border-[#8B1E3F]/20 bg-white px-3 text-xs font-semibold text-[#8B1E3F] shadow-sm transition hover:bg-[#8B1E3F]/5"
            >
              <Download className="h-3.5 w-3.5" />
              Export
            </button>
          </div>
        </div>
      </div>

      {/* Table with internal scroll */}
      <div
        className={cn(
          "flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm",
          tableCardClassName
        )}
      >
        <div className="min-h-0 flex-1 overflow-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="sticky top-0 z-30">
              <tr className="bg-[#8B1E3F] text-white">
                {DISPLAY_COLUMNS.map((col) => {
                  const isLeftAligned =
                    col === "Project Name" ||
                    col === "Sub-Category / Form Title" ||
                    col === "Category";
                  const isSortable = col !== "Delete";
                  return (
                    <th
                      key={col}
                      onClick={
                        isSortable
                          ? () => {
                              setSort((s) => toggleSortState(s, col));
                              setCurrentPage(1);
                            }
                          : undefined
                      }
                      className={cn(
                        "whitespace-nowrap border-r border-white/20 px-2.5 py-2.5 text-center font-semibold last:border-r-0",
                        isLeftAligned && "text-left",
                        isSortable &&
                          "cursor-pointer select-none hover:bg-[#7A1A37]",
                        col === "Project Name" &&
                          "sticky left-0 z-40 bg-[#8B1E3F]"
                      )}
                      style={
                        col === "Project Name"
                          ? { backgroundColor: "#8B1E3F" }
                          : undefined
                      }
                    >
                      <span className="inline-flex items-center gap-1">
                        <span>{col}</span>
                        {isSortable && (
                          <SortIcon active={sort.key === col} dir={sort.dir} />
                        )}
                      </span>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i} className="border-b border-slate-100">
                    {Array.from({ length: DISPLAY_COLUMNS.length }).map(
                      (_, j) => (
                        <td key={j} className="px-2.5 py-2.5">
                          <div className="h-3 w-full animate-pulse rounded bg-slate-100" />
                        </td>
                      )
                    )}
                  </tr>
                ))
              ) : totalCount === 0 ? (
                <tr>
                  <td
                    colSpan={DISPLAY_COLUMNS.length}
                    className="py-12 text-center text-sm text-slate-400"
                  >
                    No entries match your filters.
                  </td>
                </tr>
              ) : (
                pagedEntries.map((row, idx) => {
                  const currentLevelStatus =
                    row["Current Level Status"] || "-";
                  return (
                    <tr
                      key={idx}
                      className="border-b border-slate-100 transition hover:bg-[#FDF6EE]/40"
                    >
                      <td className="px-2.5 py-2 text-center font-semibold text-slate-400">
                        {row["S.No"]}
                      </td>
                      <td
                        className="sticky left-0 z-10 max-w-[200px] truncate border-r border-slate-100 px-2.5 py-2 font-medium text-slate-700"
                        style={{ backgroundColor: "#ffffff" }}
                      >
                        {row["Project Name"]}
                      </td>
                      <td className="px-2.5 py-2">
                        <span className="rounded bg-[#FDF0DC] px-1.5 py-0.5 text-[10px] font-medium text-[#8B1E3F]">
                          {row["Category"]}
                        </span>
                      </td>
                      <td className="max-w-[220px] px-2.5 py-2 text-slate-600">
                        <span className="line-clamp-2">
                          {row["Sub-Category / Form Title"]}
                        </span>
                      </td>
                      <td className="px-2.5 py-2 text-center font-mono text-[10px] text-slate-500">
                        {row["Form ID"]}
                      </td>
                      <td className="whitespace-nowrap px-2.5 py-2 text-center text-slate-500">
                        {row["Reporting Month"] || "-"}
                      </td>
                      <td className="whitespace-nowrap px-2.5 py-2 text-center text-slate-500">
                        {row["Created Date"]}
                      </td>
                      <td className="whitespace-nowrap px-2.5 py-2 text-center text-slate-500">
                        {row["Action Date"] || "-"}
                      </td>
                      <td className="px-2.5 py-2 text-center">
                        <LevelBadge level={row["Action Level"]} />
                      </td>
                      <td className="px-2.5 py-2 text-center">
                        <ActionBadge
                          action={row["Action (Approved / Rejected)"]}
                        />
                      </td>
                      <td className="px-2.5 py-2 text-center">
                        <CurrentLevelStatusBadge status={currentLevelStatus} />
                      </td>
                      <td className="px-2.5 py-2 text-center">
                        {row["Issues Raised"] === "0" ? (
                          <span className="text-slate-300">0</span>
                        ) : (
                          <span className="font-semibold text-red-600">
                            {row["Issues Raised"]}
                          </span>
                        )}
                      </td>
                      <td className="max-w-[160px] truncate px-2.5 py-2 text-slate-500">
                        {row["Remarks"] || "-"}
                      </td>
                      <td className="px-2.5 py-2 text-center">
                        <button
                          onClick={() =>
                            handleDeleteEntry(row._uid || "")
                          }
                          className="grid h-7 w-7 place-items-center rounded-md text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                          title="Delete entry"
                          aria-label="Delete entry"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination footer */}
        <div className="shrink-0 flex flex-col gap-2 border-t border-slate-200 px-3 py-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <span className="font-medium">Show:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="h-7 rounded border border-slate-200 bg-white px-1.5 text-xs font-semibold text-slate-700 outline-none focus:border-[#8B1E3F] focus:ring-1 focus:ring-[#8B1E3F]/20"
            >
              {[10, 20, 25, 50, 100].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
            <span className="text-slate-500">
              Showing{" "}
              <span className="font-semibold text-slate-700">
                {totalCount === 0 ? 0 : startIdx + 1}
              </span>{" "}
              to <span className="font-semibold text-slate-700">{endIdx}</span>{" "}
              of <span className="font-semibold text-[#8B1E3F]">{totalCount}</span>{" "}
              entries
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setCurrentPage(Math.max(1, safePage - 1))}
              disabled={safePage <= 1}
              className="grid h-7 w-7 place-items-center rounded border border-slate-200 text-slate-500 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Previous page"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pg) => (
              <button
                key={pg}
                onClick={() => setCurrentPage(pg)}
                className={cn(
                  "grid h-7 min-w-7 place-items-center rounded px-2 text-xs font-semibold transition",
                  safePage === pg
                    ? "bg-[#8B1E3F] text-white"
                    : "border border-slate-200 text-slate-600 hover:bg-slate-50"
                )}
              >
                {pg}
              </button>
            ))}
            <button
              onClick={() => setCurrentPage(Math.min(totalPages, safePage + 1))}
              disabled={safePage >= totalPages}
              className="grid h-7 w-7 place-items-center rounded border border-slate-200 text-slate-500 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Next page"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* ===== All Filters Drawer (slide-out from right) ===== */}
      <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
        <SheetContent
          side="right"
          className="flex w-full flex-col gap-0 border-l border-[#8B1E3F]/15 p-0 sm:max-w-[400px]"
        >
          {/* Header */}
          <SheetHeader className="flex flex-row items-center justify-between border-b border-slate-200 bg-[#FDF6EE] px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#8B1E3F] text-white">
                <Filter className="h-4 w-4" />
              </span>
              <SheetTitle className="font-[family-name:var(--font-playfair)] text-base font-bold text-[#8B1E3F]">
                All Filters
              </SheetTitle>
            </div>
          </SheetHeader>

          {/* Body — stacked filter fields */}
          <div className="flex-1 overflow-y-auto px-4 py-4">
            <div className="flex flex-col gap-3">
              {FILTERABLE_COLUMNS.map((col) => {
                const isDateColumn =
                  col === "Created Date" || col === "Action Date";
                const isNumberColumn = NUMBER_COLUMNS.includes(col);
                const allLabel = ALL_LABELS[col] || "All";
                return (
                  <div key={col} className="flex flex-col gap-1">
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                      {FILTER_LABELS[col] || col}
                    </span>
                    {isDateColumn ? (
                      /* Date calendar picker for Created Date & Action Date */
                      <div className="relative">
                        <CalendarDays className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8B1E3F]" />
                        <input
                          type="date"
                          value={pendingFilters[col] || ""}
                          onChange={(e) =>
                            setPendingFilter(col, e.target.value)
                          }
                          className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 text-sm font-medium text-slate-700 outline-none transition focus:border-[#8B1E3F] focus:bg-white focus:ring-2 focus:ring-[#8B1E3F]/10 [color-scheme:light]"
                        />
                        {pendingFilters[col] && (
                          <button
                            type="button"
                            onClick={() => setPendingFilter(col, "")}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-red-500"
                            aria-label="Clear date"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    ) : isNumberColumn ? (
                      /* Number dropdown for Issues Raised (0, 1, 2, ...) */
                      <NumberFilterSelect
                        value={pendingFilters[col] || "0"}
                        onChange={(v) => setPendingFilter(col, v)}
                        allLabel={allLabel}
                      />
                    ) : (
                      /* Inline searchable combobox for all other columns */
                      <SearchableFilterSelect
                        value={pendingFilters[col] || "all"}
                        onChange={(v) => setPendingFilter(col, v)}
                        options={uniqueValues[col] || []}
                        allLabel={allLabel}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Footer — Clear All + Apply Filters */}
          <SheetFooter className="flex-row justify-between gap-2 border-t border-slate-200 bg-white px-4 py-3">
            <button
              type="button"
              onClick={clearAllFilters}
              className="flex h-9 items-center rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              Clear All
            </button>
            <button
              type="button"
              onClick={applyFilters}
              className="flex h-9 items-center rounded-lg bg-[#8B1E3F] px-4 text-xs font-bold text-white shadow-sm transition hover:bg-[#7A1A37]"
            >
              Apply Filters
            </button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* ===== Add New Data Modal Dialog (with background blur) ===== */}
      <Dialog open={showAddForm} onOpenChange={setShowAddForm}>
        <DialogContent
          className="max-h-[90vh] w-[95vw] max-w-[1100px] overflow-y-auto border-[#8B1E3F]/15 p-0 backdrop-blur-md data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 sm:max-w-[1100px]"
        >
          {/* Blurred overlay is handled by DialogOverlay; we add backdrop-blur on content too for the glass effect */}
          <DialogHeader className="flex flex-row items-center justify-between border-b border-slate-200 bg-[#FDF6EE] px-5 py-3">
            <div className="flex items-center gap-2">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#8B1E3F] text-white">
                <Plus className="h-4 w-4" />
              </span>
              <DialogTitle className="font-[family-name:var(--font-playfair)] text-base font-bold text-[#8B1E3F]">
                Add New Entry
              </DialogTitle>
              <DialogDescription className="sr-only">
                Fill in the form below to add a new entry to the daily entry log.
              </DialogDescription>
            </div>
          </DialogHeader>
          <div className="px-5 py-4">
            <AddNewEntryForm
              projects={projects}
              onSubmit={handleAddEntry}
              onCancel={() => setShowAddForm(false)}
              nextSNo="1"
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ---------------- Inline Searchable Filter Select ---------------- */
/* Renders as an inline expanding panel inside the drawer (no Popover)       */
/* so scrolling works reliably within the Sheet.                            */

function SearchableFilterSelect({
  value,
  onChange,
  options,
  allLabel = "All",
}: {
  value: string;
  onChange: (v: string) => void;
  options: string[];
  allLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const isAll = value === "all" || !value;
  const displayValue = isAll ? allLabel : value;

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    if (!q) return options;
    return options.filter((opt) => opt.toLowerCase().includes(q));
  }, [options, search]);

  function handleSelect(val: string) {
    onChange(val);
    setOpen(false);
    setSearch("");
  }

  return (
    <div className="flex flex-col">
      {/* Trigger button */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "flex h-9 w-full items-center justify-between gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-medium outline-none transition focus:border-[#8B1E3F] focus:bg-white focus:ring-2 focus:ring-[#8B1E3F]/10",
          open && "border-[#8B1E3F] bg-white ring-2 ring-[#8B1E3F]/10"
        )}
      >
        <span
          className={cn(
            "truncate text-left",
            isAll ? "text-slate-400" : "text-slate-700"
          )}
        >
          {displayValue.length > 40
            ? displayValue.slice(0, 40) + "…"
            : displayValue}
        </span>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-slate-400 transition",
            open && "rotate-180"
          )}
        />
      </button>

      {/* Inline expanding panel */}
      {open && (
        <div className="mt-1 flex flex-col rounded-lg border border-slate-200 bg-white shadow-sm">
          {/* Search input */}
          <div className="relative border-b border-slate-100">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search..."
              autoFocus
              className="h-8 w-full bg-transparent pl-8 pr-3 text-xs outline-none placeholder:text-slate-400"
            />
          </div>

          {/* Scrollable options list */}
          <div className="max-h-[200px] overflow-y-auto py-1">
            {/* "All" option */}
            <button
              type="button"
              onClick={() => handleSelect("all")}
              className={cn(
                "flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs font-medium transition hover:bg-[#FDF6EE]/60",
                isAll && "bg-[#8B1E3F]/8 text-[#8B1E3F]"
              )}
            >
              <Check
                className={cn(
                  "h-3.5 w-3.5 shrink-0",
                  isAll ? "opacity-100" : "opacity-0"
                )}
              />
              <span>{allLabel}</span>
            </button>

            {/* Filtered options */}
            {filtered.length === 0 ? (
              <div className="px-3 py-3 text-center text-xs text-slate-400">
                No results found.
              </div>
            ) : (
              filtered.map((opt) => {
                const selected = value === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => handleSelect(opt)}
                    className={cn(
                      "flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs transition hover:bg-[#FDF6EE]/60",
                      selected && "bg-[#8B1E3F]/8 text-[#8B1E3F]"
                    )}
                  >
                    <Check
                      className={cn(
                        "h-3.5 w-3.5 shrink-0",
                        selected ? "opacity-100" : "opacity-0"
                      )}
                    />
                    <span className="truncate text-slate-700">
                      {opt.length > 50 ? opt.slice(0, 50) + "…" : opt}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------- Number Filter Select (for Issues Raised) ---------------- */

function NumberFilterSelect({
  value,
  onChange,
  allLabel = "All Issues",
  max = 20,
}: {
  value: string;
  onChange: (v: string) => void;
  allLabel?: string;
  max?: number;
}) {
  const numbers = useMemo(
    () => Array.from({ length: max + 1 }, (_, i) => String(i)),
    [max]
  );

  return (
    <div className="flex h-9 w-full items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 transition focus-within:border-[#8B1E3F] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#8B1E3F]/10">
      <Hash className="h-3.5 w-3.5 shrink-0 text-[#8B1E3F]" />
      <select
        value={value || "0"}
        onChange={(e) => onChange(e.target.value)}
        className="h-full w-full bg-transparent text-sm font-medium text-slate-700 outline-none"
      >
        <option value="all">{allLabel}</option>
        {numbers.map((n) => (
          <option key={n} value={n}>
            {n}
          </option>
        ))}
      </select>
    </div>
  );
}

/* ---------------- Sub components ---------------- */

function LevelBadge({ level }: { level: string }) {
  if (!level) return <span className="text-slate-300">-</span>;
  const num = level.replace("Level ", "");
  const labels: Record<string, string> = {
    "1": "PMC",
    "2": "PGMC",
    "3": "APCRDA",
  };
  const colors: Record<string, string> = {
    "1": "bg-blue-100 text-blue-700",
    "2": "bg-violet-100 text-violet-700",
    "3": "bg-[#8B1E3F]/10 text-[#8B1E3F]",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-bold",
        colors[num] || "bg-slate-100 text-slate-600"
      )}
    >
      {labels[num] || level}
    </span>
  );
}

function ActionBadge({ action }: { action: string }) {
  if (!action) return <span className="text-slate-300">-</span>;
  const lower = action.toLowerCase();
  if (lower.includes("approved")) {
    return (
      <span className="inline-flex items-center gap-1 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        Approved
      </span>
    );
  }
  if (lower.includes("rejected")) {
    return (
      <span className="inline-flex items-center gap-1 rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-semibold text-red-700">
        <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
        Rejected
      </span>
    );
  }
  if (lower.includes("submitted")) {
    return (
      <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
        Submitted
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
      {action}
    </span>
  );
}

function CurrentLevelStatusBadge({ status }: { status: string }) {
  if (status === "-")
    return <span className="text-slate-300">-</span>;
  const colors: Record<string, string> = {
    PMC: "bg-blue-100 text-blue-700",
    PGMC: "bg-violet-100 text-violet-700",
    APCRDA: "bg-[#8B1E3F]/10 text-[#8B1E3F]",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center rounded px-2 py-0.5 text-[10px] font-bold",
        colors[status] || "bg-slate-100 text-slate-600"
      )}
    >
      {status}
    </span>
  );
}

/* ---------------- Mini Stat Card ---------------- */

function MiniStatCard({
  label,
  value,
  icon,
  tone,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  tone: "maroon" | "green" | "amber" | "blue";
}) {
  const toneMap: Record<string, { bg: string; text: string; ring: string }> = {
    maroon: {
      bg: "bg-[#8B1E3F]/8",
      text: "text-[#8B1E3F]",
      ring: "ring-[#8B1E3F]/15",
    },
    green: {
      bg: "bg-emerald-50",
      text: "text-emerald-700",
      ring: "ring-emerald-100",
    },
    amber: {
      bg: "bg-amber-50",
      text: "text-amber-700",
      ring: "ring-amber-100",
    },
    blue: {
      bg: "bg-blue-50",
      text: "text-blue-700",
      ring: "ring-blue-100",
    },
  };
  const t = toneMap[tone];
  return (
    <div className="flex h-full items-center gap-2 rounded-lg border border-slate-100 bg-white px-2 py-0.5 shadow-sm" style={{ maxHeight: "38px" }}>
      <span
        className={cn(
          "grid h-5 w-5 shrink-0 place-items-center rounded-md ring-1",
          t.bg,
          t.text,
          t.ring
        )}
      >
        {icon}
      </span>
      <div className="leading-tight">
        <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
          {label}
        </p>
        <p className={cn("text-base font-bold", t.text)}>{value}</p>
      </div>
    </div>
  );
}

/* ---------------- Add New Entry Form ---------------- */

// Reporting month options: current month and previous 11 months
function buildReportingMonthOptions(): { value: string; label: string }[] {
  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  const now = new Date();
  const opts: { value: string; label: string }[] = [];
  for (let i = 0; i < 12; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const value = `${months[d.getMonth()]} - ${d.getFullYear()}`;
    opts.push({ value, label: value });
  }
  return opts;
}

function AddNewEntryForm({
  projects,
  onSubmit,
  onCancel,
  nextSNo,
}: {
  projects: Project[];
  onSubmit: (entry: EntryLogRow) => void;
  onCancel: () => void;
  nextSNo: string;
}) {
  const projectNames = Array.from(
    new Set(projects.map((p) => p.projectName))
  ).filter(Boolean);
  const today = new Date().toISOString().slice(0, 10);

  const SUB_CATEGORIES: Record<string, string[]> = {
    Environment: ["Environmental Compliance Monitoring Form"],
    OHS: ["OHS - MONITORING"],
    Social: [
      "Gender",
      "Labour Law Compliance",
      "Skill Training and Employment",
      "Social Safeguard Compliance for MPR",
    ],
    "Road Safety": ["Road Safety"],
  };

  const reportingMonthOptions = useMemo(() => buildReportingMonthOptions(), []);
  const defaultReportingMonth = reportingMonthOptions[0]?.value || "";

  // Form ID state: separate number (1-100) from the displayed "ID-N" string
  const [formIdNum, setFormIdNum] = useState<string>("");

  const [form, setForm] = useState<EntryLogRow>({
    "S.No": nextSNo,
    "Team Member": "",
    "Project Name": "",
    Category: "",
    "Sub-Category / Form Title": "",
    "Form ID": "",
    "Reporting Month": defaultReportingMonth,
    "Created Date": today,
    "Action Date": today,
    "Action Level": "",
    "Action (Approved / Rejected)": "",
    "Approval Work Flow": "0/3",
    "Issues Raised": "0",
    Remarks: "",
  });

  function update<K extends keyof EntryLogRow>(key: K, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  // Form ID: number input → "ID-N" string
  function handleFormIdChange(raw: string) {
    // Strip non-digits
    const digits = raw.replace(/[^0-9]/g, "");
    if (digits === "") {
      setFormIdNum("");
      update("Form ID", "");
      return;
    }
    let n = parseInt(digits, 10);
    if (isNaN(n)) n = 1;
    if (n < 1) n = 1;
    if (n > 100) n = 100;
    setFormIdNum(String(n));
    update("Form ID", `ID-${n}`);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form["Project Name"] || !form["Category"]) {
      return;
    }
    onSubmit({ ...form });
  }

  const inputCls =
    "h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm outline-none transition focus:border-[#8B1E3F] focus:bg-white focus:ring-2 focus:ring-[#8B1E3F]/10";
  const labelCls =
    "text-[10px] font-semibold uppercase tracking-wide text-slate-500";

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {/* Project Name */}
        <label className="flex flex-col gap-1">
          <span className={labelCls}>Project Name *</span>
          <select
            value={form["Project Name"]}
            onChange={(e) => update("Project Name", e.target.value)}
            className={inputCls}
            required
          >
            <option value="">Select project...</option>
            {projectNames.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </label>

        {/* Category */}
        <label className="flex flex-col gap-1">
          <span className={labelCls}>Category *</span>
          <select
            value={form["Category"]}
            onChange={(e) => {
              update("Category", e.target.value);
              update("Sub-Category / Form Title", "");
            }}
            className={inputCls}
            required
          >
            <option value="">Select category...</option>
            <option>Environment</option>
            <option>OHS</option>
            <option>Social</option>
            <option>Road Safety</option>
          </select>
        </label>

        {/* Sub-Category */}
        <label className="flex flex-col gap-1">
          <span className={labelCls}>Sub-Category / Form Title</span>
          <select
            value={form["Sub-Category / Form Title"]}
            onChange={(e) =>
              update("Sub-Category / Form Title", e.target.value)
            }
            className={inputCls}
            disabled={!form["Category"]}
          >
            <option value="">
              {form["Category"]
                ? "Select sub-category..."
                : "Select category first"}
            </option>
            {(SUB_CATEGORIES[form["Category"]] || []).map((sub) => (
              <option key={sub} value={sub}>
                {sub}
              </option>
            ))}
          </select>
        </label>

        {/* Form ID — number input with ID- prefix (1 to 100) */}
        <label className="flex flex-col gap-1">
          <span className={labelCls}>Form ID (1 – 100)</span>
          <div className="relative flex h-9 items-stretch overflow-hidden rounded-lg border border-slate-200 bg-slate-50 transition focus-within:border-[#8B1E3F] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#8B1E3F]/10">
            <span className="flex items-center gap-1 border-r border-slate-200 bg-[#8B1E3F]/8 px-2.5 text-sm font-bold text-[#8B1E3F]">
              <Hash className="h-3 w-3" />
              ID-
            </span>
            <input
              type="number"
              min="1"
              max="100"
              value={formIdNum}
              onChange={(e) => handleFormIdChange(e.target.value)}
              placeholder="Enter 1–100"
              className="w-full bg-transparent px-3 text-sm font-semibold text-slate-700 outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            />
          </div>
        </label>

        {/* Reporting Month — styled design with calendar icon */}
        <label className="flex flex-col gap-1">
          <span className={labelCls}>Reporting Month</span>
          <div className="relative">
            <CalendarDays className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8B1E3F]" />
            <select
              value={form["Reporting Month"]}
              onChange={(e) => update("Reporting Month", e.target.value)}
              className={cn(
                inputCls,
                "appearance-none pl-8 pr-8 font-medium text-[#8B1E3F]"
              )}
            >
              <option value="">Select month...</option>
              {reportingMonthOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          </div>
        </label>

        {/* Created Date */}
        <label className="flex flex-col gap-1">
          <span className={labelCls}>Created Date</span>
          <input
            type="date"
            value={form["Created Date"]}
            max={today}
            onChange={(e) => update("Created Date", e.target.value)}
            className={inputCls}
          />
        </label>

        {/* Action Date */}
        <label className="flex flex-col gap-1">
          <span className={labelCls}>Action Date</span>
          <input
            type="date"
            value={form["Action Date"]}
            max={today}
            onChange={(e) => update("Action Date", e.target.value)}
            className={inputCls}
          />
        </label>

        {/* Action Level */}
        <label className="flex flex-col gap-1">
          <span className={labelCls}>Action Level</span>
          <select
            value={form["Action Level"]}
            onChange={(e) => update("Action Level", e.target.value)}
            className={inputCls}
          >
            <option value="">Select Level</option>
            <option value="Level 1">PMC</option>
            <option value="Level 2">PGMC</option>
            <option value="Level 3">APCRDA</option>
          </select>
        </label>

        {/* Action */}
        <label className="flex flex-col gap-1">
          <span className={labelCls}>Action</span>
          <select
            value={form["Action (Approved / Rejected)"]}
            onChange={(e) =>
              update("Action (Approved / Rejected)", e.target.value)
            }
            className={inputCls}
          >
            <option value="">Select Option</option>
            <option>Submitted for approval</option>
            <option>Approved</option>
            <option>Rejected</option>
          </select>
        </label>

        {/* Issues Raised */}
        <label className="flex flex-col gap-1">
          <span className={labelCls}>Issues Raised</span>
          <input
            type="number"
            min="0"
            value={form["Issues Raised"]}
            onChange={(e) => update("Issues Raised", e.target.value)}
            className={inputCls}
          />
        </label>

        {/* Remarks */}
        <label className="flex flex-col gap-1">
          <span className={labelCls}>Remarks</span>
          <input
            value={form["Remarks"]}
            onChange={(e) => update("Remarks", e.target.value)}
            placeholder="Optional notes..."
            className={inputCls}
          />
        </label>
      </div>

      {/* Form actions */}
      <div className="mt-2 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
        <button
          type="button"
          onClick={onCancel}
          className="flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
        >
          <X className="h-3.5 w-3.5" />
          Cancel
        </button>
        <button
          type="submit"
          className="flex h-9 items-center gap-1.5 rounded-lg bg-[#8B1E3F] px-4 text-xs font-semibold text-white shadow-sm transition hover:bg-[#7A1A37]"
        >
          <Save className="h-3.5 w-3.5" />
          Save Entry
        </button>
      </div>
    </form>
  );
}

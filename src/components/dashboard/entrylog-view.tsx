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
} from "lucide-react";
import type { EntryLogRow, Project } from "@/lib/types";
import { exportToExcel } from "@/lib/export-excel";
import { cn } from "@/lib/utils";

interface Props {
  headers: string[];
  entries: EntryLogRow[];
  projects?: Project[];
  loading: boolean;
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

/**
 * Compute "Current Level Status" from Action Level + Action.
 * - PMC submitted → PMC (waiting at PMC)
 * - PMC approved → PGMC (moved to next level)
 * - PMC rejected → PMC (stays at PMC)
 * - PGMC submitted → PGMC (waiting at PGMC)
 * - PGMC approved → APCRDA (moved to next level)
 * - PGMC rejected → PMC (sent back to PMC)
 * - APCRDA submitted → APCRDA (waiting at APCRDA)
 * - APCRDA approved → APCRDA (final, stays)
 * - APCRDA rejected → PMC (sent back to PMC)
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

// Columns displayed in the table (Team Member removed, Approval Work Flow → Current Level Status)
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

export function EntryLogView({ headers, entries, projects = [], loading }: Props) {
  const [query, setQuery] = useState("");
  const [columnFilters, setColumnFilters] = useState<Record<string, string>>(
    {}
  );
  const [showAddForm, setShowAddForm] = useState(false);
  const [localEntries, setLocalEntries] = useState<EntryLogRow[]>([]);
  const [deletedServerIdx, setDeletedServerIdx] = useState<Set<number>>(
    new Set()
  );
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Combine server entries (excluding deleted) + locally added entries,
  // enriching with the computed "Current Level Status" field.
  // S.No is re-numbered sequentially (1, 2, 3...) so the newest entry
  // is always #1 and existing entries shift down.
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

  // Delete an entry by its _uid (local entries start with 'l', server with 's')
  function handleDeleteEntry(uid: string) {
    if (uid.startsWith("l")) {
      // Local entry - remove from localEntries by index
      const localIdx = parseInt(uid.slice(1), 10);
      setLocalEntries((prev) => prev.filter((_, i) => i !== localIdx));
    } else if (uid.startsWith("s")) {
      // Server entry - mark as deleted
      const serverIdx = parseInt(uid.slice(1), 10);
      setDeletedServerIdx((prev) => {
        const next = new Set(prev);
        next.add(serverIdx);
        return next;
      });
    }
  }

  // Build unique values per column for the filter dropdowns
  const uniqueValues = useMemo(() => {
    const map: Record<string, string[]> = {};
    for (const col of FILTERABLE_COLUMNS) {
      const set = new Set<string>();
      for (const e of allEntries) {
        const v = e[col];
        if (v && v.trim() !== "") set.add(v);
      }
      map[col] = Array.from(set).sort();
    }
    return map;
  }, [allEntries]);

  const filtered = useMemo(() => {
    return allEntries.filter((e) => {
      const q = query.toLowerCase();
      const matchesQuery =
        !q ||
        e["Project Name"].toLowerCase().includes(q) ||
        e["Category"].toLowerCase().includes(q) ||
        e["Sub-Category / Form Title"].toLowerCase().includes(q) ||
        e["Form ID"].toLowerCase().includes(q);
      // Per-column filter checks (also covers computed Current Level Status)
      for (const col of FILTERABLE_COLUMNS) {
        const f = columnFilters[col];
        if (f && f !== "all" && e[col] !== f) return false;
      }
      return matchesQuery;
    });
  }, [allEntries, query, columnFilters]);

  // Pagination - slice the filtered entries for the current page
  const totalCount = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  // Clamp current page if filters reduced the count
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const endIdx = Math.min(startIdx + pageSize, totalCount);
  const pagedEntries = filtered.slice(startIdx, endIdx);

  const stats = useMemo(() => {
    const approved = allEntries.filter((e) =>
      e["Action (Approved / Rejected)"].toLowerCase().includes("approved")
    ).length;
    const rejected = allEntries.filter((e) =>
      e["Action (Approved / Rejected)"].toLowerCase().includes("rejected")
    ).length;
    return { total: allEntries.length, approved, rejected };
  }, [allEntries]);

  function handleAddEntry(newEntry: EntryLogRow) {
    setLocalEntries((prev) => [newEntry, ...prev]);
    setShowAddForm(false);
    setCurrentPage(1); // Jump to first page so the new entry is visible
  }

  return (
    <div className="flex h-full flex-col gap-4">
      {/* Stat cards + search + Add New Data + Export in same row - compact height */}
      <div className="shrink-0 rounded-xl border border-slate-200 bg-white p-1.5 shadow-sm">
        <div className="flex flex-wrap items-stretch gap-2" style={{ minHeight: "40px" }}>
          {/* Stat cards - wrapped in flex-1 container to fill available space */}
          <div className="grid min-w-0 flex-1 grid-cols-1 gap-3 sm:grid-cols-3">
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
          </div>
          {/* Search + Add New Data + Export on the right - stretch to match stat card height */}
          <div className="flex shrink-0 flex-wrap items-stretch gap-2">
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
            <button
              onClick={() => setShowAddForm((s) => !s)}
              className={cn(
                "flex h-full items-center gap-1.5 rounded-lg px-3 text-xs font-semibold shadow-sm transition",
                showAddForm
                  ? "bg-[#7A1A37] text-white"
                  : "bg-[#8B1E3F] text-white hover:bg-[#7A1A37]"
              )}
            >
              {showAddForm ? (
                <X className="h-3.5 w-3.5" />
              ) : (
                <Plus className="h-3.5 w-3.5" />
              )}
              {showAddForm ? "Close Form" : "Add New Data"}
            </button>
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
                const excelRows = filtered.map((e) => ({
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

        {/* Add New Data form (activated) */}
        {showAddForm && (
          <AddNewEntryForm
            projects={projects}
            onSubmit={handleAddEntry}
            onCancel={() => setShowAddForm(false)}
            nextSNo="1"
          />
        )}
      </div>

      {/* Table with internal scroll */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="min-h-0 flex-1 overflow-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="sticky top-0 z-30">
              <tr className="bg-[#8B1E3F] text-white">
                {DISPLAY_COLUMNS.map((col, i) => {
                  const isFilterable = FILTERABLE_COLUMNS.includes(col);
                  const isLeftAligned =
                    col === "Project Name" ||
                    col === "Sub-Category / Form Title" ||
                    col === "Category";
                  return (
                    <th
                      key={col}
                      className={cn(
                        "whitespace-nowrap border-r border-white/20 px-2.5 py-2 text-center font-semibold last:border-r-0",
                        isLeftAligned && "text-left",
                        col === "Project Name" &&
                          "sticky left-0 z-40 bg-[#8B1E3F]"
                      )}
                      style={
                        col === "Project Name"
                          ? { backgroundColor: "#8B1E3F" }
                          : undefined
                      }
                    >
                      <div
                        className={cn(
                          "flex flex-col gap-1",
                          isLeftAligned ? "items-start" : "items-center"
                        )}
                      >
                        <span>{col}</span>
                        {isFilterable && (
                          <ColumnFilterSelect
                            column={col}
                            value={columnFilters[col] || "all"}
                            onChange={(v) =>
                              setColumnFilters((prev) => ({
                                ...prev,
                                [col]: v,
                              }))
                            }
                            options={uniqueValues[col] || []}
                          />
                        )}
                      </div>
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

        {/* Pagination footer - entries count + page navigation */}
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
              {[10, 25, 50, 100].map((n) => (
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

          {/* Page navigation */}
          <div className="flex items-center gap-1">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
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
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage >= totalPages}
              className="grid h-7 w-7 place-items-center rounded border border-slate-200 text-slate-500 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Next page"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Stat cards removed - keep table data clean */}
    </div>
  );
}

/* ---------------- Sub components ---------------- */

function ColumnFilterSelect({
  column,
  value,
  onChange,
  options,
}: {
  column: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
}) {
  return (
    <div className="relative w-full max-w-[140px]">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-7 w-full appearance-none rounded border border-white/30 bg-white/95 px-1.5 pr-5 text-[10px] font-medium text-slate-700 outline-none transition focus:ring-2 focus:ring-white/40"
        onClick={(e) => e.stopPropagation()}
      >
        <option value="all">All</option>
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt.length > 22 ? opt.slice(0, 22) + "…" : opt}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-1 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
    </div>
  );
}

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
  tone: "maroon" | "green" | "amber";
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

  // Sub-categories per category (Social has 4 sub-categories)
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

  const [form, setForm] = useState<EntryLogRow>({
    "S.No": nextSNo,
    "Team Member": "",
    "Project Name": "",
    Category: "",
    "Sub-Category / Form Title": "",
    "Form ID": "",
    "Reporting Month": "",
    "Created Date": today,
    "Action Date": today,
    "Action Level": "Level 1",
    "Action (Approved / Rejected)": "Submitted for approval",
    "Approval Work Flow": "0/3",
    "Issues Raised": "0",
    Remarks: "",
  });

  function update<K extends keyof EntryLogRow>(key: K, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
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
    <form
      onSubmit={handleSubmit}
      className="mt-3 rounded-lg border border-slate-200 bg-slate-50/50 p-4"
    >
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-[family-name:var(--font-playfair)] text-sm font-bold text-[#8B1E3F]">
          Add New Entry
        </h3>
        <span className="rounded bg-[#8B1E3F]/8 px-2 py-0.5 text-[10px] font-semibold text-[#8B1E3F]">
          S.No: {nextSNo}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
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

        <label className="flex flex-col gap-1">
          <span className={labelCls}>Category *</span>
          <select
            value={form["Category"]}
            onChange={(e) => {
              update("Category", e.target.value);
              // Reset sub-category when category changes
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

        <label className="flex flex-col gap-1">
          <span className={labelCls}>Form ID</span>
          <input
            value={form["Form ID"]}
            onChange={(e) => update("Form ID", e.target.value)}
            placeholder="e.g. ID-12"
            className={inputCls}
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className={labelCls}>Reporting Month</span>
          <input
            type="month"
            value={form["Reporting Month"]}
            onChange={(e) => update("Reporting Month", e.target.value)}
            className={inputCls}
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className={labelCls}>Created Date</span>
          <input
            type="date"
            value={form["Created Date"]}
            onChange={(e) => update("Created Date", e.target.value)}
            className={inputCls}
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className={labelCls}>Action Date</span>
          <input
            type="date"
            value={form["Action Date"]}
            onChange={(e) => update("Action Date", e.target.value)}
            className={inputCls}
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className={labelCls}>Action Level</span>
          <select
            value={form["Action Level"]}
            onChange={(e) => update("Action Level", e.target.value)}
            className={inputCls}
          >
            <option value="Level 1">PMC</option>
            <option value="Level 2">PGMC</option>
            <option value="Level 3">APCRDA</option>
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className={labelCls}>Action</span>
          <select
            value={form["Action (Approved / Rejected)"]}
            onChange={(e) =>
              update("Action (Approved / Rejected)", e.target.value)
            }
            className={inputCls}
          >
            <option>Submitted for approval</option>
            <option>Approved</option>
            <option>Rejected</option>
          </select>
        </label>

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

      <div className="mt-4 flex items-center justify-end gap-2">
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

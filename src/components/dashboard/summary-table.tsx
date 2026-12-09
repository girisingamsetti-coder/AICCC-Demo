"use client";

import { useMemo, useState } from "react";
import { Download, Search, ChevronDown } from "lucide-react";
import type { Project, EntryLogRow, ComputedSummary } from "@/lib/types";
import { exportToExcel } from "@/lib/export-excel";
import { DateRangePicker } from "@/components/dashboard/date-range-picker";
import {
  SummaryDrilldownWizard,
  type SummaryCellSelection,
} from "@/components/dashboard/summary-drilldown-wizard";
import { cn } from "@/lib/utils";
import {
  sortRows,
  toggleSortState,
  type SortState,
} from "@/lib/table-sort";
import { SortIcon } from "@/components/dashboard/sort-icon";

type SummarySortKey =
  | "projectName"
  | "contractor"
  | "pmc"
  | "l1a"
  | "l1r"
  | "l1p"
  | "l2a"
  | "l2r"
  | "l2p"
  | "l3a"
  | "l3r"
  | "l3p"
  | "cumAppr"
  | "cumRej"
  | "cumPend"
  | "lastActivityDate"
  | "todayActivityStatus";

const SUMMARY_SUB_HEADERS: {
  key: SummarySortKey;
  label: string;
  extraClass?: string;
}[] = [
  { key: "l1a", label: "Approved" },
  { key: "l1r", label: "Rejected" },
  { key: "l1p", label: "In Progress" },
  { key: "l2a", label: "Approved" },
  { key: "l2r", label: "Rejected" },
  { key: "l2p", label: "In Progress" },
  { key: "l3a", label: "Approved" },
  { key: "l3r", label: "Rejected" },
  { key: "l3p", label: "In Progress" },
  { key: "cumAppr", label: "Approved", extraClass: "border-l" },
  { key: "cumRej", label: "Rejected" },
  { key: "cumPend", label: "Pending" },
];

interface SummaryTableProps {
  projects: Project[];
  entries: EntryLogRow[];
  computed: ComputedSummary | null;
  dateFrom: string;
  dateTo: string;
  minDate: string;
  maxDate: string;
  onDateFromChange: (date: string) => void;
  onDateToChange: (date: string) => void;
  loading: boolean;
  /** Optional class applied to the outer table card wrapper (e.g. max-h-[540px] on Dashboard) */
  tableCardClassName?: string;
  /** Controlled filters (optional, falls back to internal state) */
  projectFilter?: string;
  onProjectFilterChange?: (val: string) => void;
  contractorFilter?: string;
  onContractorFilterChange?: (val: string) => void;
  pmcFilter?: string;
  onPmcFilterChange?: (val: string) => void;
}

export function SummaryTable({
  projects,
  entries,
  computed,
  dateFrom,
  dateTo,
  minDate,
  maxDate,
  onDateFromChange,
  onDateToChange,
  loading,
  tableCardClassName,
  projectFilter: controlledProject,
  onProjectFilterChange,
  contractorFilter: controlledContractor,
  onContractorFilterChange,
  pmcFilter: controlledPmc,
  onPmcFilterChange,
}: SummaryTableProps) {
  const [internalProject, setInternalProject] = useState("all");
  const [internalContractor, setInternalContractor] = useState("all");
  const [internalPmc, setInternalPmc] = useState("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortState<SummarySortKey>>({
    key: null,
    dir: "asc",
  });

  // Drill-down wizard state
  const [wizardOpen, setWizardOpen] = useState(false);
  const [selection, setSelection] = useState<SummaryCellSelection | null>(null);

  const projectFilter = controlledProject ?? internalProject;
  const setProjectFilter = onProjectFilterChange ?? setInternalProject;
  const contractorFilter = controlledContractor ?? internalContractor;
  const setContractorFilter = onContractorFilterChange ?? setInternalContractor;
  const pmcFilter = controlledPmc ?? internalPmc;
  const setPmcFilter = onPmcFilterChange ?? setInternalPmc;

  // Build unique filter option lists
  const projectOptions = useMemo(
    () => Array.from(new Set(projects.map((r) => r.projectName))).filter(Boolean),
    [projects]
  );
  const contractorOptions = useMemo(
    () => Array.from(new Set(projects.map((r) => r.contractor))).filter(Boolean),
    [projects]
  );
  const pmcOptions = useMemo(
    () => Array.from(new Set(projects.map((r) => r.pmc))).filter(Boolean),
    [projects]
  );

  const filtered = useMemo(() => {
    if (!computed) return [];
    const q = query.toLowerCase();
    return computed.rows.filter((r) => {
      const okProject =
        projectFilter === "all" || r.projectName === projectFilter;
      const okContractor =
        contractorFilter === "all" || r.contractor === contractorFilter;
      const okPmc = pmcFilter === "all" || r.pmc === pmcFilter;
      const okQuery =
        !q ||
        r.projectName.toLowerCase().includes(q) ||
        r.contractor.toLowerCase().includes(q) ||
        r.pmc.toLowerCase().includes(q);
      return okProject && okContractor && okPmc && okQuery;
    });
  }, [computed, projectFilter, contractorFilter, pmcFilter, query]);

  const sorted = useMemo(
    () =>
      sortRows(filtered, sort, {
        projectName: (r) => r.projectName,
        contractor: (r) => r.contractor,
        pmc: (r) => r.pmc,
        l1a: (r) => r.lvl1ApprOnDate,
        l1r: (r) => r.lvl1RejOnDate,
        l1p: (r) => r.lvl1ProgressOnDate,
        l2a: (r) => r.lvl2ApprOnDate,
        l2r: (r) => r.lvl2RejOnDate,
        l2p: (r) => r.lvl2ProgressOnDate,
        l3a: (r) => r.lvl3ApprOnDate,
        l3r: (r) => r.lvl3RejOnDate,
        l3p: (r) => r.lvl3ProgressOnDate,
        cumAppr: (r) =>
          r.lvl1ApprOnDate + r.lvl2ApprOnDate + r.lvl3ApprOnDate,
        cumRej: (r) =>
          r.lvl1RejOnDate + r.lvl2RejOnDate + r.lvl3RejOnDate,
        cumPend: (r) =>
          r.lvl1ProgressOnDate +
          r.lvl2ProgressOnDate +
          r.lvl3ProgressOnDate,
        lastActivityDate: (r) => r.lastActivityDate,
        todayActivityStatus: (r) => r.todayActivityStatus,
      }),
    [filtered, sort]
  );

  const filteredProjectNames = useMemo(
    () => new Set(filtered.map((r) => r.projectName)),
    [filtered]
  );

  const footerTotal = useMemo(() => {
    return filtered.reduce(
      (acc, r) => ({
        l1a: acc.l1a + r.lvl1ApprOnDate,
        l1r: acc.l1r + r.lvl1RejOnDate,
        l1p: acc.l1p + r.lvl1ProgressOnDate,
        l2a: acc.l2a + r.lvl2ApprOnDate,
        l2r: acc.l2r + r.lvl2RejOnDate,
        l2p: acc.l2p + r.lvl2ProgressOnDate,
        l3a: acc.l3a + r.lvl3ApprOnDate,
        l3r: acc.l3r + r.lvl3RejOnDate,
        l3p: acc.l3p + r.lvl3ProgressOnDate,
      }),
      { l1a: 0, l1r: 0, l1p: 0, l2a: 0, l2r: 0, l2p: 0, l3a: 0, l3r: 0, l3p: 0 }
    );
  }, [filtered]);

  function openDrilldown(sel: SummaryCellSelection) {
    setSelection(sel);
    setWizardOpen(true);
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      {/* Search + column filters + date filter + export */}
      <div className="shrink-0 rounded-xl border border-slate-200 bg-white p-2 shadow-sm">
        <div className="flex flex-wrap items-end gap-2">
          {/* 4 equal-width items: Search + Project Name + Contractor + PMC */}
          <div className="grid min-w-0 flex-1 grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {/* Search */}
            <div className="flex flex-col gap-0.5">
              <span className="text-[9px] font-semibold uppercase tracking-wide text-slate-400">
                Search
              </span>
              <div className="relative w-full">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search..."
                  className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm outline-none transition focus:border-[#8B1E3F] focus:bg-white focus:ring-2 focus:ring-[#8B1E3F]/10"
                />
              </div>
            </div>
            {/* Project Name filter */}
            <FilterSelect
              label="Project Name"
              value={projectFilter}
              onChange={setProjectFilter}
              options={projectOptions}
              allLabel="All Projects"
            />
            {/* Contractor filter */}
            <FilterSelect
              label="Contractor"
              value={contractorFilter}
              onChange={setContractorFilter}
              options={contractorOptions}
              allLabel="All Contractors"
            />
            {/* PMC filter */}
            <FilterSelect
              label="PMC"
              value={pmcFilter}
              onChange={setPmcFilter}
              options={pmcOptions}
              allLabel="All PMCs"
            />
          </div>
          {/* Date range filter */}
          <DateRangePicker
            dateFrom={dateFrom}
            dateTo={dateTo}
            minDate={minDate}
            maxDate={maxDate}
            onFromChange={onDateFromChange}
            onToChange={onDateToChange}
          />
          {/* Export button */}
          <button
            onClick={() => {
              const exportHeaders = [
                "Project Name",
                "Contractor",
                "PMC",
                "PMC Appr",
                "PMC Rej",
                "PMC In Prog",
                "PGMC Appr",
                "PGMC Rej",
                "PGMC In Prog",
                "APCRDA Appr",
                "APCRDA Rej",
                "APCRDA In Prog",
                "Cumulative Approved",
                "Cumulative Rejected",
                "Cumulative Pending",
                "Last Activity Date",
                "Today's Status",
              ];
              const excelRows = sorted.map((r) => ({
                "Project Name": r.projectName,
                Contractor: r.contractor,
                PMC: r.pmc,
                "PMC Appr": r.lvl1ApprOnDate,
                "PMC Rej": r.lvl1RejOnDate,
                "PMC In Prog": r.lvl1ProgressOnDate,
                "PGMC Appr": r.lvl2ApprOnDate,
                "PGMC Rej": r.lvl2RejOnDate,
                "PGMC In Prog": r.lvl2ProgressOnDate,
                "APCRDA Appr": r.lvl3ApprOnDate,
                "APCRDA Rej": r.lvl3RejOnDate,
                "APCRDA In Prog": r.lvl3ProgressOnDate,
                "Cumulative Approved":
                  r.lvl1ApprOnDate + r.lvl2ApprOnDate + r.lvl3ApprOnDate,
                "Cumulative Rejected":
                  r.lvl1RejOnDate + r.lvl2RejOnDate + r.lvl3RejOnDate,
                "Cumulative Pending":
                  r.lvl1ProgressOnDate +
                  r.lvl2ProgressOnDate +
                  r.lvl3ProgressOnDate,
                "Last Activity Date": r.lastActivityDate,
                "Today's Status": r.todayActivityStatus,
              }));
              const dateTag =
                dateFrom && dateTo
                  ? `${dateFrom}_to_${dateTo}`
                  : dateFrom || dateTo || "all";
              void exportToExcel(
                excelRows,
                `Summary_${dateTag}`,
                "Final Output Summary",
                exportHeaders
              );
            }}
            className="flex h-8 items-center justify-center gap-1.5 rounded-lg bg-[#8B1E3F] px-3 text-xs font-semibold text-white shadow-sm transition hover:bg-[#7A1A37]"
          >
            <Download className="h-3.5 w-3.5" />
            Export
          </button>
        </div>
      </div>

      {/* Table - internal scroll */}
      <div
        className={cn(
          "flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm",
          tableCardClassName
        )}
      >
        <div className="min-h-0 flex-1 overflow-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="sticky top-0 z-30">
              {/* Group header row */}
              <tr className="bg-[#8B1E3F] text-white">
                <th
                  rowSpan={2}
                  onClick={() =>
                    setSort((s) => toggleSortState(s, "projectName"))
                  }
                  className="sticky left-0 z-40 cursor-pointer border-r border-white/20 px-2 py-2 text-center align-middle font-semibold select-none hover:bg-[#7A1A37]"
                  style={{ backgroundColor: "#8B1E3F" }}
                >
                  <span className="inline-flex items-center gap-1">
                    Project Name
                    <SortIcon active={sort.key === "projectName"} dir={sort.dir} />
                  </span>
                </th>
                <th
                  rowSpan={2}
                  onClick={() =>
                    setSort((s) => toggleSortState(s, "contractor"))
                  }
                  className="cursor-pointer border-r border-white/20 bg-[#8B1E3F] px-2 py-1.5 text-center align-middle font-semibold select-none hover:bg-[#7A1A37]"
                >
                  <span className="inline-flex items-center gap-1">
                    Contractor
                    <SortIcon active={sort.key === "contractor"} dir={sort.dir} />
                  </span>
                </th>
                <th
                  rowSpan={2}
                  onClick={() => setSort((s) => toggleSortState(s, "pmc"))}
                  className="cursor-pointer border-r border-white/20 bg-[#8B1E3F] px-2 py-1.5 text-center align-middle font-semibold select-none hover:bg-[#7A1A37]"
                >
                  <span className="inline-flex items-center gap-1">
                    PMC
                    <SortIcon active={sort.key === "pmc"} dir={sort.dir} />
                  </span>
                </th>
                <th
                  colSpan={3}
                  className="border-b border-l border-r border-white/20 bg-[#8B1E3F] px-2 py-1.5 text-center font-semibold"
                >
                  PMC
                </th>
                <th
                  colSpan={3}
                  className="border-b border-l border-r border-white/20 bg-[#8B1E3F] px-2 py-1.5 text-center font-semibold"
                >
                  PGMC
                </th>
                <th
                  colSpan={3}
                  className="border-b border-l border-r border-white/20 bg-[#8B1E3F] px-2 py-1.5 text-center font-semibold"
                >
                  APCRDA
                </th>
                <th
                  colSpan={3}
                  className="border-b border-l border-r border-white/20 bg-[#8B1E3F] px-2 py-1.5 text-center font-semibold"
                >
                  Cumulative Status
                </th>
                <th
                  rowSpan={2}
                  onClick={() =>
                    setSort((s) => toggleSortState(s, "lastActivityDate"))
                  }
                  className="cursor-pointer border-l border-white/20 bg-[#8B1E3F] px-2 py-1.5 text-center align-middle font-semibold select-none hover:bg-[#7A1A37]"
                >
                  <span className="inline-flex items-center gap-1">
                    Last Activity
                    <SortIcon
                      active={sort.key === "lastActivityDate"}
                      dir={sort.dir}
                    />
                  </span>
                </th>
                <th
                  rowSpan={2}
                  onClick={() =>
                    setSort((s) => toggleSortState(s, "todayActivityStatus"))
                  }
                  className="cursor-pointer border-l border-white/20 bg-[#8B1E3F] px-2 py-1.5 text-center align-middle font-semibold select-none hover:bg-[#7A1A37]"
                >
                  <span className="inline-flex items-center gap-1">
                    Today&apos;s Status
                    <SortIcon
                      active={sort.key === "todayActivityStatus"}
                      dir={sort.dir}
                    />
                  </span>
                </th>
              </tr>
              {/* Sub header row */}
              <tr className="bg-[#7A1A37] text-white">
                {SUMMARY_SUB_HEADERS.map((col) => (
                  <th
                    key={col.key}
                    onClick={() => setSort((s) => toggleSortState(s, col.key))}
                    className={cn(
                      "cursor-pointer border-r border-white/20 bg-[#7A1A37] px-2 py-1.5 text-center font-medium select-none hover:bg-[#6A1630]",
                      col.extraClass
                    )}
                  >
                    <span className="inline-flex items-center justify-center gap-1 whitespace-nowrap">
                      {col.label}
                      <SortIcon active={sort.key === col.key} dir={sort.dir} />
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i} className="border-b border-slate-100">
                    {Array.from({ length: 17 }).map((_, j) => (
                      <td key={j} className="px-2 py-2.5">
                        <div className="h-3 w-full animate-pulse rounded bg-slate-100" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : sorted.length === 0 ? (
                <tr>
                  <td
                    colSpan={17}
                    className="py-12 text-center text-sm text-slate-400"
                  >
                    No projects match your filters.
                  </td>
                </tr>
              ) : (
                sorted.map((row, idx) => {
                  const cumAppr =
                    row.lvl1ApprOnDate +
                    row.lvl2ApprOnDate +
                    row.lvl3ApprOnDate;
                  const cumRej =
                    row.lvl1RejOnDate + row.lvl2RejOnDate + row.lvl3RejOnDate;
                  const cumPend =
                    row.lvl1ProgressOnDate +
                    row.lvl2ProgressOnDate +
                    row.lvl3ProgressOnDate;

                  return (
                    <tr
                      key={row.projectName + idx}
                      className="border-b border-slate-100 transition hover:bg-[#FDF6EE]/40"
                    >
                      <td
                        className="sticky left-0 z-10 max-w-[220px] truncate border-r border-slate-100 px-2 py-2 font-medium text-slate-700"
                        style={{ backgroundColor: "#ffffff" }}
                      >
                        {row.projectName}
                      </td>
                      <td className="border-r border-slate-100 px-2 py-2 text-center text-slate-600">
                        {row.contractor || "-"}
                      </td>
                      <td className="border-r border-slate-100 px-2 py-2 text-center text-slate-600">
                        {row.pmc || "-"}
                      </td>

                      {/* PMC (Level 1) */}
                      <NumCell
                        value={row.lvl1ApprOnDate}
                        tone="green"
                        onClick={() =>
                          openDrilldown({
                            projectName: row.projectName,
                            level: "Level 1",
                            action: "approved",
                            stageLabel: "PMC (Level 1)",
                            statusLabel: "Approved",
                            expectedCount: row.lvl1ApprOnDate,
                          })
                        }
                      />
                      <NumCell
                        value={row.lvl1RejOnDate}
                        tone="red"
                        onClick={() =>
                          openDrilldown({
                            projectName: row.projectName,
                            level: "Level 1",
                            action: "rejected",
                            stageLabel: "PMC (Level 1)",
                            statusLabel: "Rejected",
                            expectedCount: row.lvl1RejOnDate,
                          })
                        }
                      />
                      <NumCell
                        value={row.lvl1ProgressOnDate}
                        tone="blue"
                        onClick={() =>
                          openDrilldown({
                            projectName: row.projectName,
                            level: "Level 1",
                            action: "submitted",
                            stageLabel: "PMC (Level 1)",
                            statusLabel: "In Progress",
                            expectedCount: row.lvl1ProgressOnDate,
                          })
                        }
                      />

                      {/* PGMC (Level 2) */}
                      <NumCell
                        value={row.lvl2ApprOnDate}
                        tone="green"
                        onClick={() =>
                          openDrilldown({
                            projectName: row.projectName,
                            level: "Level 2",
                            action: "approved",
                            stageLabel: "PGMC (Level 2)",
                            statusLabel: "Approved",
                            expectedCount: row.lvl2ApprOnDate,
                          })
                        }
                      />
                      <NumCell
                        value={row.lvl2RejOnDate}
                        tone="red"
                        onClick={() =>
                          openDrilldown({
                            projectName: row.projectName,
                            level: "Level 2",
                            action: "rejected",
                            stageLabel: "PGMC (Level 2)",
                            statusLabel: "Rejected",
                            expectedCount: row.lvl2RejOnDate,
                          })
                        }
                      />
                      <NumCell
                        value={row.lvl2ProgressOnDate}
                        tone="blue"
                        onClick={() =>
                          openDrilldown({
                            projectName: row.projectName,
                            level: "Level 2",
                            action: "submitted",
                            stageLabel: "PGMC (Level 2)",
                            statusLabel: "In Progress",
                            expectedCount: row.lvl2ProgressOnDate,
                          })
                        }
                      />

                      {/* APCRDA (Level 3) */}
                      <NumCell
                        value={row.lvl3ApprOnDate}
                        tone="green"
                        onClick={() =>
                          openDrilldown({
                            projectName: row.projectName,
                            level: "Level 3",
                            action: "approved",
                            stageLabel: "APCRDA (Level 3)",
                            statusLabel: "Approved",
                            expectedCount: row.lvl3ApprOnDate,
                          })
                        }
                      />
                      <NumCell
                        value={row.lvl3RejOnDate}
                        tone="red"
                        onClick={() =>
                          openDrilldown({
                            projectName: row.projectName,
                            level: "Level 3",
                            action: "rejected",
                            stageLabel: "APCRDA (Level 3)",
                            statusLabel: "Rejected",
                            expectedCount: row.lvl3RejOnDate,
                          })
                        }
                      />
                      <NumCell
                        value={row.lvl3ProgressOnDate}
                        tone="blue"
                        onClick={() =>
                          openDrilldown({
                            projectName: row.projectName,
                            level: "Level 3",
                            action: "submitted",
                            stageLabel: "APCRDA (Level 3)",
                            statusLabel: "In Progress",
                            expectedCount: row.lvl3ProgressOnDate,
                          })
                        }
                      />

                      {/* Cumulative Status across all 3 levels */}
                      <NumCell
                        value={cumAppr}
                        tone="green"
                        onClick={() =>
                          openDrilldown({
                            projectName: row.projectName,
                            level: "all",
                            action: "approved",
                            stageLabel: "Cumulative Status",
                            statusLabel: "Approved",
                            expectedCount: cumAppr,
                          })
                        }
                      />
                      <NumCell
                        value={cumRej}
                        tone="red"
                        onClick={() =>
                          openDrilldown({
                            projectName: row.projectName,
                            level: "all",
                            action: "rejected",
                            stageLabel: "Cumulative Status",
                            statusLabel: "Rejected",
                            expectedCount: cumRej,
                          })
                        }
                      />
                      <NumCell
                        value={cumPend}
                        tone="amber"
                        onClick={() =>
                          openDrilldown({
                            projectName: row.projectName,
                            level: "all",
                            action: "submitted",
                            stageLabel: "Cumulative Status",
                            statusLabel: "Pending",
                            expectedCount: cumPend,
                          })
                        }
                      />

                      <td className="border-l border-slate-100 px-2 py-2 text-center text-slate-500">
                        {row.lastActivityDate}
                      </td>
                      <td className="border-l border-slate-100 px-2 py-2 text-center">
                        <StatusPill status={row.todayActivityStatus} />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            {!loading && filtered.length > 0 && (
              <tfoot className="sticky bottom-0 z-20">
                <tr className="font-bold text-[#8B1E3F]">
                  <td
                    className="sticky left-0 z-30 border-r border-amber-200 px-2 py-2.5 text-center"
                    style={{ backgroundColor: "#FDF0DC" }}
                  >
                    TOTAL
                  </td>
                  <td
                    colSpan={2}
                    className="border-r border-amber-200 px-2 py-2.5 text-center"
                    style={{ backgroundColor: "#FDF0DC" }}
                  >
                    -
                  </td>
                  <TotalNumCell
                    value={footerTotal.l1a}
                    onClick={() =>
                      openDrilldown({
                        projectName: null,
                        level: "Level 1",
                        action: "approved",
                        stageLabel: "PMC (Level 1)",
                        statusLabel: "Approved",
                        expectedCount: footerTotal.l1a,
                      })
                    }
                  />
                  <TotalNumCell
                    value={footerTotal.l1r}
                    onClick={() =>
                      openDrilldown({
                        projectName: null,
                        level: "Level 1",
                        action: "rejected",
                        stageLabel: "PMC (Level 1)",
                        statusLabel: "Rejected",
                        expectedCount: footerTotal.l1r,
                      })
                    }
                  />
                  <TotalNumCell
                    value={footerTotal.l1p}
                    onClick={() =>
                      openDrilldown({
                        projectName: null,
                        level: "Level 1",
                        action: "submitted",
                        stageLabel: "PMC (Level 1)",
                        statusLabel: "In Progress",
                        expectedCount: footerTotal.l1p,
                      })
                    }
                  />
                  <TotalNumCell
                    value={footerTotal.l2a}
                    onClick={() =>
                      openDrilldown({
                        projectName: null,
                        level: "Level 2",
                        action: "approved",
                        stageLabel: "PGMC (Level 2)",
                        statusLabel: "Approved",
                        expectedCount: footerTotal.l2a,
                      })
                    }
                  />
                  <TotalNumCell
                    value={footerTotal.l2r}
                    onClick={() =>
                      openDrilldown({
                        projectName: null,
                        level: "Level 2",
                        action: "rejected",
                        stageLabel: "PGMC (Level 2)",
                        statusLabel: "Rejected",
                        expectedCount: footerTotal.l2r,
                      })
                    }
                  />
                  <TotalNumCell
                    value={footerTotal.l2p}
                    onClick={() =>
                      openDrilldown({
                        projectName: null,
                        level: "Level 2",
                        action: "submitted",
                        stageLabel: "PGMC (Level 2)",
                        statusLabel: "In Progress",
                        expectedCount: footerTotal.l2p,
                      })
                    }
                  />
                  <TotalNumCell
                    value={footerTotal.l3a}
                    onClick={() =>
                      openDrilldown({
                        projectName: null,
                        level: "Level 3",
                        action: "approved",
                        stageLabel: "APCRDA (Level 3)",
                        statusLabel: "Approved",
                        expectedCount: footerTotal.l3a,
                      })
                    }
                  />
                  <TotalNumCell
                    value={footerTotal.l3r}
                    onClick={() =>
                      openDrilldown({
                        projectName: null,
                        level: "Level 3",
                        action: "rejected",
                        stageLabel: "APCRDA (Level 3)",
                        statusLabel: "Rejected",
                        expectedCount: footerTotal.l3r,
                      })
                    }
                  />
                  <TotalNumCell
                    value={footerTotal.l3p}
                    onClick={() =>
                      openDrilldown({
                        projectName: null,
                        level: "Level 3",
                        action: "submitted",
                        stageLabel: "APCRDA (Level 3)",
                        statusLabel: "In Progress",
                        expectedCount: footerTotal.l3p,
                      })
                    }
                  />
                  <TotalNumCell
                    value={footerTotal.l1a + footerTotal.l2a + footerTotal.l3a}
                    onClick={() =>
                      openDrilldown({
                        projectName: null,
                        level: "all",
                        action: "approved",
                        stageLabel: "Cumulative Status",
                        statusLabel: "Approved",
                        expectedCount:
                          footerTotal.l1a + footerTotal.l2a + footerTotal.l3a,
                      })
                    }
                  />
                  <TotalNumCell
                    value={footerTotal.l1r + footerTotal.l2r + footerTotal.l3r}
                    onClick={() =>
                      openDrilldown({
                        projectName: null,
                        level: "all",
                        action: "rejected",
                        stageLabel: "Cumulative Status",
                        statusLabel: "Rejected",
                        expectedCount:
                          footerTotal.l1r + footerTotal.l2r + footerTotal.l3r,
                      })
                    }
                  />
                  <TotalNumCell
                    value={footerTotal.l1p + footerTotal.l2p + footerTotal.l3p}
                    onClick={() =>
                      openDrilldown({
                        projectName: null,
                        level: "all",
                        action: "submitted",
                        stageLabel: "Cumulative Status",
                        statusLabel: "Pending",
                        expectedCount:
                          footerTotal.l1p + footerTotal.l2p + footerTotal.l3p,
                      })
                    }
                  />
                  <td
                    colSpan={2}
                    className="px-2 py-2.5 text-center"
                    style={{ backgroundColor: "#FDF0DC" }}
                  >
                    -
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* Drill-down Wizard with Matching Daily Entry Records Table */}
      <SummaryDrilldownWizard
        open={wizardOpen}
        onOpenChange={setWizardOpen}
        selection={selection}
        entries={entries}
        filteredProjectNames={filteredProjectNames}
        dateFrom={dateFrom}
        dateTo={dateTo}
      />
    </div>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
  allLabel = "All",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
  allLabel?: string;
}) {
  return (
    <label className="flex w-full flex-col gap-0.5">
      <span className="text-[9px] font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </span>
      <div className="relative w-full">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-8 w-full appearance-none rounded-lg border border-slate-200 bg-slate-50 pl-2 pr-7 text-xs font-medium text-slate-700 outline-none transition focus:border-[#8B1E3F] focus:bg-white focus:ring-2 focus:ring-[#8B1E3F]/10"
        >
          <option value="all">{allLabel}</option>
          {options.map((opt) => (
            <option key={opt} value={opt}>
              {opt.length > 30 ? opt.slice(0, 30) + "…" : opt}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
      </div>
    </label>
  );
}

function NumCell({
  value,
  tone = "default",
  onClick,
}: {
  value: number;
  tone?: "default" | "green" | "red" | "amber" | "maroon" | "blue";
  onClick: () => void;
}) {
  if (!value) {
    return (
      <td className="border-r border-slate-100 px-2 py-2 text-center text-slate-300">
        <button
          type="button"
          onClick={onClick}
          title="View matching records"
          className="inline-flex min-w-6 items-center justify-center rounded px-1.5 py-0.5 text-slate-300 transition hover:bg-slate-100 hover:text-slate-500"
        >
          0
        </button>
      </td>
    );
  }
  const toneClasses: Record<string, string> = {
    default: "text-slate-700 hover:bg-slate-100",
    green: "text-emerald-700 hover:bg-emerald-50",
    red: "text-red-600 hover:bg-red-50",
    amber: "text-amber-600 hover:bg-amber-50",
    maroon: "font-semibold text-[#8B1E3F] hover:bg-[#FDF0F2]",
    blue: "text-blue-600 hover:bg-blue-50",
  };
  return (
    <td className="border-r border-slate-100 px-2 py-2 text-center">
      <button
        type="button"
        onClick={onClick}
        title="Click to open related Daily Entry Log records"
        className={cn(
          "inline-flex min-w-6 cursor-pointer items-center justify-center rounded px-1.5 py-0.5 font-semibold underline decoration-dotted underline-offset-2 transition",
          toneClasses[tone]
        )}
      >
        {value}
      </button>
    </td>
  );
}

function TotalNumCell({
  value,
  onClick,
}: {
  value: number;
  onClick: () => void;
}) {
  return (
    <td
      className="border-r border-amber-200 px-2 py-2.5 text-center"
      style={{ backgroundColor: "#FDF0DC" }}
    >
      <button
        type="button"
        onClick={onClick}
        title="Click to open all matching Daily Entry Log records"
        className="inline-flex min-w-6 cursor-pointer items-center justify-center rounded px-1.5 py-0.5 font-bold text-[#8B1E3F] underline decoration-dotted underline-offset-2 transition hover:bg-amber-200/50"
      >
        {value}
      </button>
    </td>
  );
}

function StatusPill({ status }: { status: string }) {
  const isActive = status === "Active";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold",
        isActive
          ? "bg-emerald-100 text-emerald-700"
          : "bg-slate-100 text-slate-500"
      )}
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          isActive ? "bg-emerald-500" : "bg-slate-400"
        )}
      />
      {isActive ? "Active" : "No Activity"}
    </span>
  );
}

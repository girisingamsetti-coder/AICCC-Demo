"use client";

import { useMemo, useState } from "react";
import {
  Calendar,
  Download,
  Search,
  TrendingUp,
  CheckCircle2,
  Clock,
  FileText,
  ChevronDown,
} from "lucide-react";
import type { Project, EntryLogRow, ComputedSummary } from "@/lib/types";
import { computeSummary } from "@/lib/compute-summary";
import { exportToExcel } from "@/lib/export-excel";
import { cn } from "@/lib/utils";

interface Props {
  projects: Project[];
  entries: EntryLogRow[];
  defaultDate: string;
  minDate: string;
  maxDate: string;
  loading: boolean;
}

export function SummaryView({
  projects,
  entries,
  defaultDate,
  minDate,
  maxDate,
  loading,
}: Props) {
  const [selectedDate, setSelectedDate] = useState(defaultDate);
  const [projectFilter, setProjectFilter] = useState("all");
  const [hodFilter, setHodFilter] = useState("all");
  const [contractorFilter, setContractorFilter] = useState("all");
  const [pmcFilter, setPmcFilter] = useState("all");
  const [query, setQuery] = useState("");


  // Compute summary for the selected date
  const computed: ComputedSummary | null = useMemo(() => {
    if (!projects.length) return null;
    return computeSummary(projects, entries, selectedDate);
  }, [projects, entries, selectedDate]);

  // Build unique filter option lists
  const projectOptions = useMemo(
    () => Array.from(new Set(projects.map((r) => r.projectName))).filter(Boolean),
    [projects]
  );
  const hodOptions = useMemo(
    () => Array.from(new Set(projects.map((r) => r.hod))).filter(Boolean),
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
      const okHod = hodFilter === "all" || r.hod === hodFilter;
      const okContractor =
        contractorFilter === "all" || r.contractor === contractorFilter;
      const okPmc = pmcFilter === "all" || r.pmc === pmcFilter;
      const okQuery =
        !q ||
        r.projectName.toLowerCase().includes(q) ||
        r.hod.toLowerCase().includes(q) ||
        r.contractor.toLowerCase().includes(q) ||
        r.pmc.toLowerCase().includes(q);
      return okProject && okHod && okContractor && okPmc && okQuery;
    });
  }, [computed, projectFilter, hodFilter, contractorFilter, pmcFilter, query]);

  const total = computed?.total;

  return (
    <div className="flex h-full flex-col gap-4">
      {/* Row 1: KPI cards (fills full width) */}
      <div className="shrink-0 rounded-xl border border-amber-100 bg-white p-1.5 shadow-sm">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" style={{ minHeight: "40px" }}>
          <KpiCard
            label="Cumulative Created"
            value={total?.cum_created ?? 0}
            icon={<FileText className="h-4 w-4" />}
            tone="maroon"
          />
          <KpiCard
            label="APCRDA Approved"
            value={total?.cum_l3a ?? 0}
            icon={<CheckCircle2 className="h-4 w-4" />}
            tone="green"
          />
          <KpiCard
            label="Cumulative Pending"
            value={total?.cum_pending ?? 0}
            icon={<Clock className="h-4 w-4" />}
            tone="amber"
          />
          <KpiCard
            label="Created (On Date)"
            value={total?.created_on ?? 0}
            icon={<TrendingUp className="h-4 w-4" />}
            tone="blue"
          />
        </div>
      </div>

      {/* Row 2: search + column filters (equal width) + date filter + export */}
      <div className="shrink-0 rounded-xl border border-slate-200 bg-white p-2 shadow-sm">
        <div className="flex flex-wrap items-end gap-2">
          {/* 5 equal-width items: Search + Project Name + HOD + Contractor + PMC */}
          <div className="grid min-w-0 flex-1 grid-cols-1 gap-2 sm:grid-cols-3 lg:grid-cols-5">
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
            />
            {/* HOD filter */}
            <FilterSelect
              label="HOD"
              value={hodFilter}
              onChange={setHodFilter}
              options={hodOptions}
            />
            {/* Contractor filter */}
            <FilterSelect
              label="Contractor"
              value={contractorFilter}
              onChange={setContractorFilter}
              options={contractorOptions}
            />
            {/* PMC filter */}
            <FilterSelect
              label="PMC"
              value={pmcFilter}
              onChange={setPmcFilter}
              options={pmcOptions}
            />
          </div>
          {/* Date filter - dark glassmorphism style */}
          <div className="ml-auto flex items-center gap-2 rounded-xl border border-[#3a424d] bg-[#1c2129] px-3 py-1.5 shadow-sm">
            <Calendar className="h-4 w-4 shrink-0 text-[#4be0d8]" />
            <span className="whitespace-nowrap text-xs font-medium text-[#8b93a1]">
              Date:
            </span>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value || defaultDate)}
              className="h-7 rounded-lg border border-[#3a424d] bg-[#1a1f27] px-2 text-xs font-semibold text-[#e8eaed] outline-none focus:border-[#4be0d8] focus:ring-1 focus:ring-[#4be0d8]/50 [color-scheme:dark]"
            />
            <button
              onClick={() => setSelectedDate(defaultDate)}
              className="flex h-7 items-center rounded-lg px-3 text-[10px] font-semibold text-white shadow-sm transition hover:opacity-90"
              style={{
                background:
                  "linear-gradient(90deg, #2bd9d0, #3b82f6, #8b5cf6)",
              }}
              title="Clear to default date"
            >
              Clear
            </button>
          </div>
          {/* Export button */}
          <button
            onClick={() => {
              const exportHeaders = [
                "Project Name",
                "HOD",
                "Contractor",
                "PMC",
                "Created (On Date)",
                "PMC Appr",
                "PMC Rej",
                "PMC In Prog",
                "PGMC Appr",
                "PGMC Rej",
                "PGMC In Prog",
                "APCRDA Appr",
                "APCRDA Rej",
                "APCRDA In Prog",
                "Cumulative Created",
                "Cumulative Approved",
                "Cumulative Pending",
                "Last Activity Date",
                "Today's Status",
              ];
              const excelRows = filtered.map((r) => ({
                "Project Name": r.projectName,
                HOD: r.hod,
                Contractor: r.contractor,
                PMC: r.pmc,
                "Created (On Date)": r.createdOnDate,
                "PMC Appr": r.lvl1ApprOnDate,
                "PMC Rej": r.lvl1RejOnDate,
                "PMC In Prog": r.lvl1ProgressOnDate,
                "PGMC Appr": r.lvl2ApprOnDate,
                "PGMC Rej": r.lvl2RejOnDate,
                "PGMC In Prog": r.lvl2ProgressOnDate,
                "APCRDA Appr": r.lvl3ApprOnDate,
                "APCRDA Rej": r.lvl3RejOnDate,
                "APCRDA In Prog": r.lvl3ProgressOnDate,
                "Cumulative Created": r.cumCreated,
                "Cumulative Approved": r.cumLvl3Appr,
                "Cumulative Pending": r.cumPending,
                "Last Activity Date": r.lastActivityDate,
                "Today's Status": r.todayActivityStatus,
              }));
              void exportToExcel(
                excelRows,
                `Summary_${selectedDate}`,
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

      {/* Table - internal scroll only, no page scroll */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="min-h-0 flex-1 overflow-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="sticky top-0 z-30">
              {/* Group header row */}
              <tr className="bg-[#8B1E3F] text-white">
                <th
                  rowSpan={2}
                  className="sticky left-0 z-40 border-r border-white/20 px-2 py-2 text-center align-middle font-semibold"
                  style={{ backgroundColor: '#8B1E3F' }}
                >
                  Project Name
                </th>
                <th
                  rowSpan={2}
                  className="border-r border-white/20 bg-[#8B1E3F] px-2 py-1.5 text-center align-middle font-semibold"
                >
                  HOD
                </th>
                <th
                  rowSpan={2}
                  className="border-r border-white/20 bg-[#8B1E3F] px-2 py-1.5 text-center align-middle font-semibold"
                >
                  Contractor
                </th>
                <th
                  rowSpan={2}
                  className="border-r border-white/20 bg-[#8B1E3F] px-2 py-1.5 text-center align-middle font-semibold"
                >
                  PMC
                </th>
                <th className="border-b border-white/20 bg-[#8B1E3F] px-2 py-1.5 text-center font-semibold">
                  Selected Date
                </th>
                <th
                  colSpan={3}
                  className="border-l border-r border-b border-white/20 bg-[#8B1E3F] px-2 py-1.5 text-center font-semibold"
                >
                  PMC (On Date)
                </th>
                <th
                  colSpan={3}
                  className="border-l border-r border-b border-white/20 bg-[#8B1E3F] px-2 py-1.5 text-center font-semibold"
                >
                  PGMC (On Date)
                </th>
                <th
                  colSpan={3}
                  className="border-l border-r border-b border-white/20 bg-[#8B1E3F] px-2 py-1.5 text-center font-semibold"
                >
                  APCRDA (On Date)
                </th>
                <th
                  colSpan={3}
                  className="border-l border-r border-b border-white/20 bg-[#8B1E3F] px-2 py-1.5 text-center font-semibold"
                >
                  Cumulative Status (Till Date)
                </th>
                <th
                  rowSpan={2}
                  className="border-l border-white/20 bg-[#8B1E3F] px-2 py-1.5 text-center align-middle font-semibold"
                >
                  Last Activity
                </th>
                <th
                  rowSpan={2}
                  className="border-l border-white/20 bg-[#8B1E3F] px-2 py-1.5 text-center align-middle font-semibold"
                >
                  Today&apos;s Status
                </th>
              </tr>
              {/* Sub header row */}
              <tr className="bg-[#7A1A37] text-white">
                <th className="border-l border-r border-white/20 bg-[#7A1A37] px-2 py-1.5 text-center font-medium">
                  Created
                </th>
                <th className="border-r border-white/20 bg-[#7A1A37] px-2 py-1.5 text-center font-medium">
                  Appr
                </th>
                <th className="border-r border-white/20 bg-[#7A1A37] px-2 py-1.5 text-center font-medium">
                  Rej
                </th>
                <th className="border-r border-white/20 bg-[#7A1A37] px-2 py-1.5 text-center font-medium">
                  In Prog
                </th>
                <th className="border-r border-white/20 bg-[#7A1A37] px-2 py-1.5 text-center font-medium">
                  Appr
                </th>
                <th className="border-r border-white/20 bg-[#7A1A37] px-2 py-1.5 text-center font-medium">
                  Rej
                </th>
                <th className="border-r border-white/20 bg-[#7A1A37] px-2 py-1.5 text-center font-medium">
                  In Prog
                </th>
                <th className="border-r border-white/20 bg-[#7A1A37] px-2 py-1.5 text-center font-medium">
                  Appr
                </th>
                <th className="border-r border-white/20 bg-[#7A1A37] px-2 py-1.5 text-center font-medium">
                  Rej
                </th>
                <th className="border-r border-white/20 bg-[#7A1A37] px-2 py-1.5 text-center font-medium">
                  In Prog
                </th>
                <th className="border-l border-r border-white/20 bg-[#7A1A37] px-2 py-1.5 text-center font-medium">
                  Created
                </th>
                <th className="border-r border-white/20 bg-[#7A1A37] px-2 py-1.5 text-center font-medium">
                  Appr
                </th>
                <th className="border-r border-white/20 bg-[#7A1A37] px-2 py-1.5 text-center font-medium">
                  Pending
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i} className="border-b border-slate-100">
                    {Array.from({ length: 19 }).map((_, j) => (
                      <td key={j} className="px-2 py-2.5">
                        <div className="h-3 w-full animate-pulse rounded bg-slate-100" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={19}
                    className="py-12 text-center text-sm text-slate-400"
                  >
                    No projects match your filters.
                  </td>
                </tr>
              ) : (
                filtered.map((row, idx) => (
                  <tr
                    key={row.projectName + idx}
                    className="border-b border-slate-100 transition hover:bg-[#FDF6EE]/40"
                  >
                    <td
                      className="sticky left-0 z-10 max-w-[220px] truncate border-r border-slate-100 px-2 py-2 font-medium text-slate-700"
                      style={{ backgroundColor: '#ffffff' }}
                    >
                      {row.projectName}
                    </td>
                    <td className="border-r border-slate-100 px-2 py-2 text-center text-slate-600">
                      {row.hod || "-"}
                    </td>
                    <td className="border-r border-slate-100 px-2 py-2 text-center text-slate-600">
                      {row.contractor || "-"}
                    </td>
                    <td className="border-r border-slate-100 px-2 py-2 text-center text-slate-600">
                      {row.pmc || "-"}
                    </td>
                    <NumCell value={row.createdOnDate} />
                    <NumCell value={row.lvl1ApprOnDate} tone="green" />
                    <NumCell value={row.lvl1RejOnDate} tone="red" />
                    <NumCell value={row.lvl1ProgressOnDate} tone="blue" />
                    <NumCell value={row.lvl2ApprOnDate} tone="green" />
                    <NumCell value={row.lvl2RejOnDate} tone="red" />
                    <NumCell value={row.lvl2ProgressOnDate} tone="blue" />
                    <NumCell value={row.lvl3ApprOnDate} tone="green" />
                    <NumCell value={row.lvl3RejOnDate} tone="red" />
                    <NumCell value={row.lvl3ProgressOnDate} tone="blue" />
                    <NumCell value={row.cumCreated} tone="maroon" />
                    <NumCell value={row.cumLvl3Appr} tone="green" />
                    <NumCell value={row.cumPending} tone="amber" />
                    <td className="border-l border-slate-100 px-2 py-2 text-center text-slate-500">
                      {row.lastActivityDate}
                    </td>
                    <td className="border-l border-slate-100 px-2 py-2 text-center">
                      <StatusPill status={row.todayActivityStatus} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {!loading && filtered.length > 0 && (
              <tfoot className="sticky bottom-0 z-20">
                <tr className="font-bold text-[#8B1E3F]">
                  <td
                    className="sticky left-0 z-30 border-r border-amber-200 px-2 py-2.5 text-center"
                    style={{ backgroundColor: '#FDF0DC' }}
                  >
                    TOTAL
                  </td>
                  <td
                    colSpan={3}
                    className="border-r border-amber-200 px-2 py-2.5 text-center"
                    style={{ backgroundColor: '#FDF0DC' }}
                  >
                    -
                  </td>
                  <td className="border-r border-amber-200 px-2 py-2.5 text-center" style={{ backgroundColor: '#FDF0DC' }}>
                    {total?.created_on ?? 0}
                  </td>
                  <td className="border-r border-amber-200 px-2 py-2.5 text-center" style={{ backgroundColor: '#FDF0DC' }}>
                    {total?.l1a ?? 0}
                  </td>
                  <td className="border-r border-amber-200 px-2 py-2.5 text-center" style={{ backgroundColor: '#FDF0DC' }}>
                    {total?.l1r ?? 0}
                  </td>
                  <td className="border-r border-amber-200 px-2 py-2.5 text-center" style={{ backgroundColor: '#FDF0DC' }}>
                    {total?.l1p ?? 0}
                  </td>
                  <td className="border-r border-amber-200 px-2 py-2.5 text-center" style={{ backgroundColor: '#FDF0DC' }}>
                    {total?.l2a ?? 0}
                  </td>
                  <td className="border-r border-amber-200 px-2 py-2.5 text-center" style={{ backgroundColor: '#FDF0DC' }}>
                    {total?.l2r ?? 0}
                  </td>
                  <td className="border-r border-amber-200 px-2 py-2.5 text-center" style={{ backgroundColor: '#FDF0DC' }}>
                    {total?.l2p ?? 0}
                  </td>
                  <td className="border-r border-amber-200 px-2 py-2.5 text-center" style={{ backgroundColor: '#FDF0DC' }}>
                    {total?.l3a ?? 0}
                  </td>
                  <td className="border-r border-amber-200 px-2 py-2.5 text-center" style={{ backgroundColor: '#FDF0DC' }}>
                    {total?.l3r ?? 0}
                  </td>
                  <td className="border-r border-amber-200 px-2 py-2.5 text-center" style={{ backgroundColor: '#FDF0DC' }}>
                    {total?.l3p ?? 0}
                  </td>
                  <td className="border-r border-amber-200 px-2 py-2.5 text-center" style={{ backgroundColor: '#FDF0DC' }}>
                    {total?.cum_created ?? 0}
                  </td>
                  <td className="border-r border-amber-200 px-2 py-2.5 text-center" style={{ backgroundColor: '#FDF0DC' }}>
                    {total?.cum_l3a ?? 0}
                  </td>
                  <td className="border-r border-amber-200 px-2 py-2.5 text-center" style={{ backgroundColor: '#FDF0DC' }}>
                    {total?.cum_pending ?? 0}
                  </td>
                  <td colSpan={2} className="px-2 py-2.5 text-center" style={{ backgroundColor: '#FDF0DC' }}>
                    -
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
}

function HeaderFilterSelect({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  options: string[];
}) {
  return (
    <div className="relative w-full max-w-[160px]">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onClick={(e) => e.stopPropagation()}
        className="h-7 w-full appearance-none rounded border border-white/30 bg-white/95 px-1.5 pr-5 text-[10px] font-medium text-slate-700 outline-none transition focus:ring-2 focus:ring-white/40"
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

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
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
          <option value="all">All</option>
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
}: {
  value: number;
  tone?: "default" | "green" | "red" | "amber" | "maroon" | "blue";
}) {
  if (!value) {
    return (
      <td className="border-r border-slate-100 px-2 py-2 text-center text-slate-300">
        0
      </td>
    );
  }
  const toneClasses: Record<string, string> = {
    default: "text-slate-700",
    green: "text-emerald-700",
    red: "text-red-600",
    amber: "text-amber-600",
    maroon: "font-semibold text-[#8B1E3F]",
    blue: "text-blue-600",
  };
  return (
    <td className="border-r border-slate-100 px-2 py-2 text-center">
      <span className={cn("font-semibold", toneClasses[tone])}>{value}</span>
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

function KpiCard({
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
      <div className="min-w-0">
        <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
          {label}
        </p>
        <p className={cn("text-base font-bold leading-tight", t.text)}>
          {value}
        </p>
      </div>
    </div>
  );
}

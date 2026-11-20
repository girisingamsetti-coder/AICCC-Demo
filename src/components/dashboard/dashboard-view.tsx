"use client";

import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Activity,
  TrendingUp,
  AlertTriangle,
  ChevronDown,
  Building2,
} from "lucide-react";
import type { Project, EntryLogRow } from "@/lib/types";
import {
  buildDashboardData,
  getCurrentLevelStatus,
} from "@/lib/dashboard-data";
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

const MAROON = "#8B1E3F";
const MAROON_LIGHT = "#b8526f";
const GREEN = "#16a34a";
const AMBER = "#d97706";
const BLUE = "#2563eb";
const RED = "#dc2626";
const TEAL = "#0d9488";
const PURPLE = "#7c3aed";
const SLATE = "#64748b";

export function DashboardView({
  projects,
  entries,
  defaultDate,
  minDate,
  maxDate,
  loading,
}: Props) {
  const [selectedDate, setSelectedDate] = useState(defaultDate);
  const [projectFilter, setProjectFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const data = useMemo(() => {
    if (!projects.length) return null;
    return buildDashboardData(
      projects,
      entries,
      selectedDate,
      minDate,
      maxDate,
      { project: projectFilter, category: categoryFilter }
    );
  }, [projects, entries, selectedDate, minDate, maxDate, projectFilter, categoryFilter]);

  const projectOptions = useMemo(
    () =>
      Array.from(new Set(entries.map((r) => r["Project Name"]).filter(Boolean)))
        .sort((a, b) => a.localeCompare(b)),
    [entries]
  );
  const categoryOptions = useMemo(
    () =>
      Array.from(new Set(entries.map((r) => r["Category"]).filter(Boolean))).sort(
        (a, b) => a.localeCompare(b)
      ),
    [entries]
  );

  const handleExport = () => {
    if (!data) return;
    const rows = data.topProjects.map((p) => ({
      "Project Name": p.projectName,
      HOD: p.hod,
      Contractor: p.contractor,
      PMC: p.pmc,
      Created: p.created,
      Approved: p.approved,
      Rejected: p.rejected,
      Pending: p.pending,
      "Last Activity": p.lastActivity || "-",
    }));
    void exportToExcel(rows, `Dashboard_${selectedDate}`, "Dashboard Summary");
  };

  if (!data) {
    return (
      <div className="grid h-full place-items-center text-sm text-slate-400">
        No data available.
      </div>
    );
  }

  const levelPieData = data.levelBreakdown.map((l) => ({
    name: l.shortLabel,
    value: l.total,
    level: l.level,
  }));
  const LEVEL_COLORS: Record<string, string> = {
    PMC: BLUE,
    PGMC: AMBER,
    APCRDA: MAROON,
  };

  const categoryBarData = data.categoryBreakdown.slice(0, 6);

  return (
    <div className="flex flex-col gap-3">
      {/* KPI cards row */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        <KpiCard
          label="Total Forms"
          value={data.totalCreated}
          sub={`across ${projects.length} projects`}
          icon={<FileText className="h-4 w-4" />}
          tone="maroon"
        />
        <KpiCard
          label="Approved"
          value={data.totalApproved}
          sub="all levels"
          icon={<CheckCircle2 className="h-4 w-4" />}
          tone="green"
        />
        <KpiCard
          label="Pending"
          value={data.totalPending}
          sub="in progress"
          icon={<Clock className="h-4 w-4" />}
          tone="amber"
        />
        <KpiCard
          label="Rejected"
          value={data.totalRejected}
          sub="all levels"
          icon={<AlertTriangle className="h-4 w-4" />}
          tone="red"
        />
        <KpiCard
          label="Today Created"
          value={data.todayCreated}
          sub={selectedDate}
          icon={<TrendingUp className="h-4 w-4" />}
          tone="blue"
        />
        <KpiCard
          label="Active Projects"
          value={data.activeProjects}
          sub={`on ${selectedDate}`}
          icon={<Activity className="h-4 w-4" />}
          tone="teal"
        />
      </div>

      {/* Filter row */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-2 shadow-sm">
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
          <Calendar className="h-4 w-4 text-[#8B1E3F]" />
          Filters
        </div>

        <FilterSelect
          label="Project"
          value={projectFilter}
          onChange={setProjectFilter}
          options={projectOptions}
        />
        <FilterSelect
          label="Category"
          value={categoryFilter}
          onChange={setCategoryFilter}
          options={categoryOptions}
        />

        <div className="ml-auto flex items-center gap-2 rounded-xl border border-[#3a424d] bg-[#1c2129] px-3 py-1.5 shadow-sm">
          <Calendar className="h-4 w-4 shrink-0 text-[#4be0d8]" />
          <span className="whitespace-nowrap text-xs font-medium text-[#8b93a1]">
            As-at:
          </span>
          <input
            type="date"
            value={selectedDate}
            min={minDate}
            max={maxDate}
            onChange={(e) => setSelectedDate(e.target.value || defaultDate)}
            className="h-7 rounded-lg border border-[#3a424d] bg-[#1a1f27] px-2 text-xs font-semibold text-[#e8eaed] outline-none focus:border-[#4be0d8] focus:ring-1 focus:ring-[#4be0d8]/50 [color-scheme:dark]"
          />
          <button
            onClick={() => setSelectedDate(defaultDate)}
            className="flex h-7 items-center rounded-lg px-3 text-[10px] font-semibold text-white shadow-sm transition hover:opacity-90"
            style={{
              background: "linear-gradient(90deg, #2bd9d0, #3b82f6, #8b5cf6)",
            }}
            title="Reset to default date"
          >
            Reset
          </button>
        </div>

        <button
          onClick={handleExport}
          className="flex h-8 items-center justify-center gap-1.5 rounded-lg bg-[#8B1E3F] px-3 text-xs font-semibold text-white shadow-sm transition hover:bg-[#7A1A37]"
        >
          <Download className="h-3.5 w-3.5" />
          Export
        </button>
      </div>

      {/* Charts row 1 — Daily activity trend (wide) + Level pie (narrow) */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <Panel
          title="Daily Activity Trend"
          subtitle={`Created / Approved / Rejected (${minDate} → ${maxDate})`}
          className="lg:col-span-2"
          icon={<TrendingUp className="h-4 w-4" />}
        >
          <div className="h-[260px] w-full">
            {data.dailyActivity.every(
              (p) => !p.created && !p.approved && !p.rejected
            ) ? (
              <EmptyChart label="No activity in selected range" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={data.dailyActivity}
                  margin={{ top: 8, right: 16, left: -8, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="gCreated" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={MAROON} stopOpacity={0.4} />
                      <stop offset="100%" stopColor={MAROON} stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="gApproved" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={GREEN} stopOpacity={0.4} />
                      <stop offset="100%" stopColor={GREEN} stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="gRejected" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={RED} stopOpacity={0.4} />
                      <stop offset="100%" stopColor={RED} stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 10, fill: "#64748b" }}
                    tickLine={false}
                    axisLine={{ stroke: "#cbd5e1" }}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 10, fill: "#64748b" }}
                    tickLine={false}
                    axisLine={{ stroke: "#cbd5e1" }}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 8,
                      border: "1px solid #e2e8f0",
                      fontSize: 12,
                      boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
                    }}
                    labelStyle={{ fontWeight: 600, color: "#1e293b" }}
                  />
                  <Legend
                    wrapperStyle={{ fontSize: 11 }}
                    iconType="circle"
                  />
                  <Area
                    type="monotone"
                    dataKey="created"
                    name="Created"
                    stroke={MAROON}
                    strokeWidth={2}
                    fill="url(#gCreated)"
                  />
                  <Area
                    type="monotone"
                    dataKey="approved"
                    name="Approved"
                    stroke={GREEN}
                    strokeWidth={2}
                    fill="url(#gApproved)"
                  />
                  <Area
                    type="monotone"
                    dataKey="rejected"
                    name="Rejected"
                    stroke={RED}
                    strokeWidth={2}
                    fill="url(#gRejected)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </Panel>

        <Panel
          title="Approvals by Level"
          subtitle="Submitted / Approved / Rejected"
          icon={<CheckCircle2 className="h-4 w-4" />}
        >
          <div className="flex h-[260px] w-full flex-col">
            {levelPieData.every((p) => !p.value) ? (
              <EmptyChart label="No level data" />
            ) : (
              <>
                <div className="h-[180px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={levelPieData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={42}
                        outerRadius={70}
                        paddingAngle={2}
                      >
                        {levelPieData.map((entry, idx) => (
                          <Cell
                            key={idx}
                            fill={LEVEL_COLORS[entry.name] || SLATE}
                            stroke="#ffffff"
                            strokeWidth={2}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          borderRadius: 8,
                          border: "1px solid #e2e8f0",
                          fontSize: 12,
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="grid grid-cols-3 gap-1 px-2 pb-2">
                  {data.levelBreakdown.map((l) => (
                    <div
                      key={l.level}
                      className="rounded-md border border-slate-100 bg-slate-50/50 px-2 py-1 text-center"
                    >
                      <div className="flex items-center justify-center gap-1">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{
                            backgroundColor:
                              LEVEL_COLORS[l.shortLabel] || SLATE,
                          }}
                        />
                        <span className="text-[10px] font-semibold text-slate-600">
                          {l.shortLabel}
                        </span>
                      </div>
                      <div className="mt-0.5 text-sm font-bold text-slate-800">
                        {l.total}
                      </div>
                      <div className="text-[9px] text-slate-400">
                        A{l.approved} R{l.rejected} P{l.inProgress}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </Panel>
      </div>

      {/* Charts row 2 — Top projects bar + Category bar */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <Panel
          title="Top Projects by Activity"
          subtitle="Total form actions per project"
          icon={<Building2 className="h-4 w-4" />}
        >
          <div className="h-[260px] w-full">
            {data.topProjects.length === 0 ? (
              <EmptyChart label="No project activity yet" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.topProjects}
                  layout="vertical"
                  margin={{ top: 8, right: 16, left: 8, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#e2e8f0"
                    horizontal={false}
                  />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fontSize: 10, fill: "#64748b" }}
                    tickLine={false}
                    axisLine={{ stroke: "#cbd5e1" }}
                  />
                  <YAxis
                    type="category"
                    dataKey="projectName"
                    tick={{ fontSize: 10, fill: "#475569" }}
                    tickLine={false}
                    axisLine={{ stroke: "#cbd5e1" }}
                    width={120}
                    tickFormatter={(v: string) =>
                      v.length > 18 ? v.slice(0, 18) + "…" : v
                    }
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 8,
                      border: "1px solid #e2e8f0",
                      fontSize: 12,
                    }}
                    cursor={{ fill: "rgba(139,30,63,0.04)" }}
                  />
                  <Legend wrapperStyle={{ fontSize: 11 }} iconType="circle" />
                  <Bar
                    dataKey="approved"
                    name="Approved"
                    stackId="a"
                    fill={GREEN}
                    radius={[0, 0, 0, 0]}
                  />
                  <Bar
                    dataKey="pending"
                    name="Pending"
                    stackId="a"
                    fill={AMBER}
                  />
                  <Bar
                    dataKey="rejected"
                    name="Rejected"
                    stackId="a"
                    fill={RED}
                    radius={[0, 4, 4, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Panel>

        <Panel
          title="Forms by Category"
          subtitle="Approved vs Pending vs Rejected"
          icon={<FileText className="h-4 w-4" />}
        >
          <div className="h-[260px] w-full">
            {categoryBarData.length === 0 ? (
              <EmptyChart label="No category data" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={categoryBarData}
                  margin={{ top: 8, right: 16, left: -8, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#e2e8f0"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="category"
                    tick={{ fontSize: 10, fill: "#64748b" }}
                    tickLine={false}
                    axisLine={{ stroke: "#cbd5e1" }}
                    interval={0}
                    angle={-12}
                    textAnchor="end"
                    height={50}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 10, fill: "#64748b" }}
                    tickLine={false}
                    axisLine={{ stroke: "#cbd5e1" }}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 8,
                      border: "1px solid #e2e8f0",
                      fontSize: 12,
                    }}
                    cursor={{ fill: "rgba(139,30,63,0.04)" }}
                  />
                  <Legend wrapperStyle={{ fontSize: 11 }} iconType="circle" />
                  <Bar dataKey="approved" name="Approved" stackId="c" fill={GREEN} />
                  <Bar dataKey="pending" name="Pending" stackId="c" fill={AMBER} />
                  <Bar
                    dataKey="rejected"
                    name="Rejected"
                    stackId="c"
                    fill={RED}
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Panel>
      </div>

      {/* Recent activity table */}
      <Panel
        title="Recent Activity"
        subtitle="Latest form submissions & approvals"
        icon={<Activity className="h-4 w-4" />}
      >
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="bg-[#8B1E3F] text-white">
              <tr>
                <th className="border-r border-white/15 px-3 py-2 font-semibold">
                  Project
                </th>
                <th className="border-r border-white/15 px-3 py-2 font-semibold">
                  Category
                </th>
                <th className="border-r border-white/15 px-3 py-2 font-semibold">
                  Form ID
                </th>
                <th className="border-r border-white/15 px-3 py-2 text-center font-semibold">
                  Level
                </th>
                <th className="border-r border-white/15 px-3 py-2 text-center font-semibold">
                  Action
                </th>
                <th className="border-r border-white/15 px-3 py-2 text-center font-semibold">
                  Status
                </th>
                <th className="border-r border-white/15 px-3 py-2 text-center font-semibold">
                  Created
                </th>
                <th className="px-3 py-2 text-center font-semibold">
                  Action Date
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i} className="border-b border-slate-100">
                    {Array.from({ length: 8 }).map((_, j) => (
                      <td key={j} className="px-3 py-2.5">
                        <div className="h-3 w-full animate-pulse rounded bg-slate-100" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : data.recentEntries.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="py-8 text-center text-sm text-slate-400"
                  >
                    No recent activity.
                  </td>
                </tr>
              ) : (
                data.recentEntries.map((r, idx) => (
                  <tr
                    key={idx}
                    className="border-b border-slate-100 transition hover:bg-[#FDF6EE]/40"
                  >
                    <td className="max-w-[220px] truncate px-3 py-2 font-medium text-slate-700">
                      {r.projectName}
                    </td>
                    <td className="px-3 py-2 text-slate-600">{r.category}</td>
                    <td className="px-3 py-2 font-mono text-[11px] text-slate-500">
                      {r.formId}
                    </td>
                    <td className="px-3 py-2 text-center text-slate-600">
                      {r.actionLevel}
                    </td>
                    <td className="px-3 py-2 text-center">
                      <ActionPill action={r.action} />
                    </td>
                    <td className="px-3 py-2 text-center">
                      <StatusChip status={r.status} />
                    </td>
                    <td className="px-3 py-2 text-center text-slate-500">
                      {r.createdDate}
                    </td>
                    <td className="px-3 py-2 text-center text-slate-500">
                      {r.actionDate}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}

/* ---------- Reusable building blocks ---------- */

function Panel({
  title,
  subtitle,
  icon,
  className,
  children,
}: {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className={cn(
        "flex flex-col rounded-xl border border-slate-200 bg-white p-3 shadow-sm",
        className
      )}
    >
      <header className="mb-2 flex items-start gap-2">
        {icon && (
          <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md bg-[#8B1E3F]/8 text-[#8B1E3F] ring-1 ring-[#8B1E3F]/15">
            {icon}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-bold text-slate-800">{title}</h3>
          {subtitle && (
            <p className="truncate text-[11px] text-slate-400">{subtitle}</p>
          )}
        </div>
      </header>
      <div className="min-h-0 flex-1">{children}</div>
    </section>
  );
}

function KpiCard({
  label,
  value,
  sub,
  icon,
  tone,
}: {
  label: string;
  value: number;
  sub?: string;
  icon: React.ReactNode;
  tone: "maroon" | "green" | "amber" | "blue" | "red" | "teal";
}) {
  const toneMap: Record<string, { bg: string; text: string; ring: string; bar: string }> = {
    maroon: {
      bg: "bg-[#8B1E3F]/8",
      text: "text-[#8B1E3F]",
      ring: "ring-[#8B1E3F]/15",
      bar: "bg-[#8B1E3F]",
    },
    green: {
      bg: "bg-emerald-50",
      text: "text-emerald-700",
      ring: "ring-emerald-100",
      bar: "bg-emerald-500",
    },
    amber: {
      bg: "bg-amber-50",
      text: "text-amber-700",
      ring: "ring-amber-100",
      bar: "bg-amber-500",
    },
    blue: {
      bg: "bg-blue-50",
      text: "text-blue-700",
      ring: "ring-blue-100",
      bar: "bg-blue-500",
    },
    red: {
      bg: "bg-red-50",
      text: "text-red-700",
      ring: "ring-red-100",
      bar: "bg-red-500",
    },
    teal: {
      bg: "bg-teal-50",
      text: "text-teal-700",
      ring: "ring-teal-100",
      bar: "bg-teal-500",
    },
  };
  const t = toneMap[tone];
  return (
    <div className="relative overflow-hidden rounded-xl border border-slate-100 bg-white p-3 shadow-sm transition hover:shadow-md">
      <span className={cn("absolute inset-y-0 left-0 w-1", t.bar)} />
      <div className="flex items-start gap-2 pl-1">
        <span
          className={cn(
            "grid h-8 w-8 shrink-0 place-items-center rounded-lg ring-1",
            t.bg,
            t.text,
            t.ring
          )}
        >
          {icon}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">
            {label}
          </p>
          <p className={cn("text-2xl font-bold leading-tight", t.text)}>
            {value}
          </p>
          {sub && (
            <p className="truncate text-[10px] text-slate-400" title={sub}>
              {sub}
            </p>
          )}
        </div>
      </div>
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
    <label className="flex flex-col gap-0.5">
      <span className="text-[9px] font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </span>
      <div className="relative">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-8 w-full min-w-[140px] appearance-none rounded-lg border border-slate-200 bg-slate-50 pl-2 pr-7 text-xs font-medium text-slate-700 outline-none transition focus:border-[#8B1E3F] focus:bg-white focus:ring-2 focus:ring-[#8B1E3F]/10"
        >
          <option value="all">All</option>
          {options.map((opt) => (
            <option key={opt} value={opt}>
              {opt.length > 40 ? opt.slice(0, 40) + "…" : opt}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
      </div>
    </label>
  );
}

function ActionPill({ action }: { action: string }) {
  const a = (action || "").toLowerCase();
  let cls = "bg-slate-100 text-slate-600";
  if (a.includes("approved")) cls = "bg-emerald-100 text-emerald-700";
  else if (a.includes("rejected")) cls = "bg-red-100 text-red-700";
  else if (a.includes("submitted")) cls = "bg-amber-100 text-amber-700";
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold",
        cls
      )}
    >
      {action}
    </span>
  );
}

function StatusChip({ status }: { status: string }) {
  const palette: Record<string, string> = {
    PMC: "bg-blue-100 text-blue-700",
    PGMC: "bg-amber-100 text-amber-700",
    APCRDA: "bg-[#8B1E3F]/10 text-[#8B1E3F]",
  };
  const cls = palette[status] || "bg-slate-100 text-slate-500";
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-semibold",
        cls
      )}
    >
      {status}
    </span>
  );
}

function EmptyChart({ label }: { label: string }) {
  return (
    <div className="grid h-full place-items-center text-center text-xs text-slate-400">
      <div className="flex flex-col items-center gap-1">
        <FileText className="h-6 w-6 text-slate-300" />
        <span>{label}</span>
      </div>
    </div>
  );
}

// Re-export so callers can derive the same status mapping if needed.
export { getCurrentLevelStatus };

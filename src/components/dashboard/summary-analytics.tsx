"use client";

import { useMemo } from "react";
import {
  Building2,
  FileCheck2,
  FilePlus2,
  XCircle,
  Clock,
  TrendingUp,
  Layers,
  PieChart as PieChartIcon,
  Activity,
  ShieldCheck,
  Briefcase,
  FileText,
  AreaChart as AreaChartIcon,
  Award,
  AlertTriangle,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { format, parseISO, isValid } from "date-fns";
import type { Project, EntryLogRow, ComputedSummary } from "@/lib/types";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { cn } from "@/lib/utils";

interface SummaryAnalyticsProps {
  projects: Project[];
  entries: EntryLogRow[];
  overallSummary: ComputedSummary | null;
  minDate: string;
  maxDate: string;
  loading?: boolean;
}

const CATEGORY_COLORS: Record<string, string> = {
  OHS: "#8B1E3F",
  Environment: "#059669",
  Social: "#D97706",
  "Road Safety": "#2563EB",
};

const FALLBACK_COLORS = ["#8B1E3F", "#059669", "#D97706", "#2563EB", "#7C3AED"];

const trendConfig = {
  approved: { label: "Approved", color: "#059669" },
  submitted: { label: "Submitted", color: "#2563EB" },
  rejected: { label: "Rejected", color: "#DC2626" },
  issues: { label: "Issues Raised", color: "#D97706" },
} satisfies ChartConfig;

const levelConfig = {
  approved: { label: "Approved", color: "#059669" },
  inProgress: { label: "In Progress", color: "#2563EB" },
  rejected: { label: "Rejected", color: "#DC2626" },
} satisfies ChartConfig;

const projectConfig = {
  approved: { label: "Approved", color: "#059669" },
  inProgress: { label: "In Progress", color: "#2563EB" },
  rejected: { label: "Rejected", color: "#DC2626" },
} satisfies ChartConfig;

const pmcConfig = {
  approved: { label: "Approved", color: "#059669" },
  pending: { label: "Pending", color: "#D97706" },
  rejected: { label: "Rejected", color: "#DC2626" },
} satisfies ChartConfig;

const cumulativeConfig = {
  cumApproved: { label: "Cum. Approved", color: "#059669" },
  cumSubmitted: { label: "Cum. Submitted", color: "#2563EB" },
  cumRejected: { label: "Cum. Rejected", color: "#DC2626" },
} satisfies ChartConfig;

const FORM_SHORT_LABELS: Record<string, string> = {
  "Environmental Compliance Monitoring Form": "Env. Compliance",
  "OHS - MONITORING": "OHS Monitoring",
  "Skill Training and Employment": "Skill Training",
  "Social Safeguard Compliance for MPR": "Social Safeguard",
  "Labour Law Compliance": "Labour Law",
  "Road Safety": "Road Safety",
  Gender: "Gender",
};

function formatShortDate(dateStr: string): string {
  if (!dateStr) return "-";
  const d = parseISO(dateStr);
  if (!isValid(d)) return dateStr;
  return format(d, "dd MMM");
}

function getEffectiveDate(e: EntryLogRow): string {
  return e["Action Date"] || e["Created Date"] || "";
}

export function SummaryAnalytics({
  projects,
  entries,
  overallSummary,
  minDate,
  maxDate,
  loading = false,
}: SummaryAnalyticsProps) {
  // ===== Top 6 Category Lifecycle Donut Cards (EHS, Social (Nov), Social, OHS, Road Safety, Environment) =====
  const lifecycleCards = useMemo(() => {
    const forms = new Map<string, EntryLogRow[]>();
    for (const e of entries) {
      const k = `${e["Project Name"]}||${e["Form ID"] || ""}`;
      if (!forms.has(k)) forms.set(k, []);
      forms.get(k)!.push(e);
    }

    const latestPerForm: EntryLogRow[] = [];
    for (const [, list] of forms) {
      const sorted = [...list].sort((a, b) => {
        const da = getEffectiveDate(a);
        const db = getEffectiveDate(b);
        if (da !== db) return da.localeCompare(db);
        const pa = (a["Action (Approved / Rejected)"] || "")
          .toLowerCase()
          .includes("submitted")
          ? 0
          : 1;
        const pb = (b["Action (Approved / Rejected)"] || "")
          .toLowerCase()
          .includes("submitted")
          ? 0
          : 1;
        return pa - pb;
      });
      latestPerForm.push(sorted[sorted.length - 1]);
    }

    function buildCard(
      title: string,
      predicate: (e: EntryLogRow) => boolean
    ) {
      let pmc = 0;
      let pgmc = 0;
      let crda = 0;
      let approved = 0;
      let rejected = 0;

      for (const last of latestPerForm) {
        if (!predicate(last)) continue;
        const lv = last["Action Level"] || "";
        const act = (last["Action (Approved / Rejected)"] || "").toLowerCase();
        if (act === "rejected") rejected += 1;
        else if (act === "approved" && lv === "Level 3") approved += 1;
        else if (act.includes("submitted") && lv === "Level 1") pmc += 1;
        else if (
          (act === "approved" && lv === "Level 1") ||
          (act.includes("submitted") && lv === "Level 2")
        ) {
          pgmc += 1;
        } else {
          crda += 1;
        }
      }

      const created = pmc + pgmc + crda + approved + rejected;
      const pending = pmc + pgmc + crda;
      return {
        title,
        created,
        pending,
        pmc,
        pgmc,
        crda,
        approved,
        rejected,
      };
    }

    return [
      buildCard("EHS", () => true),
      buildCard(
        "Social (Nov)",
        (e) =>
          e.Category === "Social" && e["Reporting Month"] === "November - 2026"
      ),
      buildCard("Social", (e) => e.Category === "Social"),
      buildCard("OHS", (e) => e.Category === "OHS"),
      buildCard("Road Safety", (e) => e.Category === "Road Safety"),
      buildCard("Environment", (e) => e.Category === "Environment"),
    ];
  }, [entries]);

  // ===== Top Executive KPIs (All Data) =====
  const kpis = useMemo(() => {
    const activeProjects =
      overallSummary?.rows.filter((r) => r.todayActivityStatus === "Active")
        .length ?? 0;
    const totalProjects = projects.length;
    const activePct = totalProjects
      ? Math.round((activeProjects / totalProjects) * 100)
      : 0;

    let totalIssues = 0;
    let submittedCount = 0;
    let actionedCount = 0;

    for (const e of entries) {
      totalIssues += parseInt(e["Issues Raised"] || "0", 10) || 0;
      const act = (e["Action (Approved / Rejected)"] || "").toLowerCase();
      if (act.includes("submitted")) submittedCount += 1;
      if (act === "approved" || act === "rejected") actionedCount += 1;
    }

    const totalCreated = overallSummary?.total.cum_created ?? 0;
    const totalApprovals = overallSummary?.total.cum_all_appr ?? 0;
    const finalL3Approvals = overallSummary?.total.cum_l3a ?? 0;
    const totalRejections = overallSummary?.total.cum_all_rej ?? 0;
    const totalPending = Math.max(0, overallSummary?.total.cum_pending ?? 0);
    const rejectionRate = actionedCount
      ? Math.round((totalRejections / actionedCount) * 100)
      : 0;

    return {
      totalProjects,
      activeProjects,
      activePct,
      totalCreated,
      totalEntries: entries.length,
      totalApprovals,
      finalL3Approvals,
      totalRejections,
      totalIssues,
      rejectionRate,
      totalPending,
      submittedCount,
    };
  }, [projects.length, entries, overallSummary]);

  // ===== Chart 1: Daily Workflow Velocity & Issues Trend =====
  const dailyTrendData = useMemo(() => {
    const map = new Map<
      string,
      {
        rawDate: string;
        date: string;
        approved: number;
        submitted: number;
        rejected: number;
        issues: number;
      }
    >();

    for (const e of entries) {
      const d = getEffectiveDate(e);
      if (!d) continue;
      if (!map.has(d)) {
        map.set(d, {
          rawDate: d,
          date: formatShortDate(d),
          approved: 0,
          submitted: 0,
          rejected: 0,
          issues: 0,
        });
      }
      const b = map.get(d)!;
      const act = (e["Action (Approved / Rejected)"] || "").toLowerCase();
      if (act === "approved") b.approved += 1;
      else if (act === "rejected") b.rejected += 1;
      else if (act.includes("submitted")) b.submitted += 1;
      b.issues += parseInt(e["Issues Raised"] || "0", 10) || 0;
    }

    return Array.from(map.values()).sort((a, b) =>
      a.rawDate.localeCompare(b.rawDate)
    );
  }, [entries]);

  // ===== Chart 2: 3-Tier Approval Funnel (PMC -> PGMC -> APCRDA) =====
  const levelData = useMemo(() => {
    const t = overallSummary?.total;
    return [
      {
        level: "PMC (L1)",
        approved: t?.l1a ?? 0,
        inProgress: t?.l1p ?? 0,
        rejected: t?.l1r ?? 0,
      },
      {
        level: "PGMC (L2)",
        approved: t?.l2a ?? 0,
        inProgress: t?.l2p ?? 0,
        rejected: t?.l2r ?? 0,
      },
      {
        level: "APCRDA (L3)",
        approved: t?.l3a ?? 0,
        inProgress: t?.l3p ?? 0,
        rejected: t?.l3r ?? 0,
      },
    ];
  }, [overallSummary]);

  // ===== Chart 3: E&S Category Distribution =====
  const categoryData = useMemo(() => {
    const map = new Map<string, { count: number; issues: number }>();
    for (const e of entries) {
      const cat = e.Category || "Other";
      const prev = map.get(cat) ?? { count: 0, issues: 0 };
      prev.count += 1;
      prev.issues += parseInt(e["Issues Raised"] || "0", 10) || 0;
      map.set(cat, prev);
    }
    const total = entries.length || 1;
    return Array.from(map.entries())
      .map(([name, val], idx) => ({
        name,
        count: val.count,
        issues: val.issues,
        pct: Math.round((val.count / total) * 100),
        fill:
          CATEGORY_COLORS[name] ??
          FALLBACK_COLORS[idx % FALLBACK_COLORS.length],
      }))
      .sort((a, b) => b.count - a.count);
  }, [entries]);

  const categoryChartConfig = useMemo(() => {
    const cfg: ChartConfig = {};
    for (const item of categoryData) {
      cfg[item.name] = { label: item.name, color: item.fill };
    }
    return cfg;
  }, [categoryData]);

  // ===== Chart 4: Top Active Projects =====
  const topProjectsData = useMemo(() => {
    if (!overallSummary) return [];
    return overallSummary.rows
      .map((r) => {
        const approved = r.lvl1ApprOnDate + r.lvl2ApprOnDate + r.lvl3ApprOnDate;
        const rejected = r.lvl1RejOnDate + r.lvl2RejOnDate + r.lvl3RejOnDate;
        const inProgress =
          r.lvl1ProgressOnDate + r.lvl2ProgressOnDate + r.lvl3ProgressOnDate;
        return {
          project: r.projectName,
          approved,
          inProgress,
          rejected,
          total: approved + rejected + inProgress,
        };
      })
      .filter((r) => r.total > 0)
      .sort((a, b) => b.total - a.total)
      .slice(0, 7);
  }, [overallSummary]);

  // ===== Chart 5: PMC Performance =====
  const pmcData = useMemo(() => {
    if (!overallSummary) return [];
    const map = new Map<
      string,
      {
        pmc: string;
        projects: number;
        approved: number;
        pending: number;
        rejected: number;
      }
    >();

    for (const r of overallSummary.rows) {
      const pmcName = r.pmc || "Unassigned";
      if (!map.has(pmcName)) {
        map.set(pmcName, {
          pmc: pmcName,
          projects: 0,
          approved: 0,
          pending: 0,
          rejected: 0,
        });
      }
      const item = map.get(pmcName)!;
      item.projects += 1;
      item.approved += r.lvl1ApprOnDate + r.lvl2ApprOnDate + r.lvl3ApprOnDate;
      item.rejected += r.lvl1RejOnDate + r.lvl2RejOnDate + r.lvl3RejOnDate;
      item.pending += Math.max(0, r.cumPending);
    }

    return Array.from(map.values())
      .filter((x) => x.approved + x.pending + x.rejected > 0)
      .sort(
        (a, b) =>
          b.approved +
          b.pending +
          b.rejected -
          (a.approved + a.pending + a.rejected)
      )
      .slice(0, 7);
  }, [overallSummary]);

  // ===== Chart 6: Contractor Performance =====
  const contractorData = useMemo(() => {
    if (!overallSummary) return [];
    const map = new Map<
      string,
      {
        contractor: string;
        projects: number;
        approved: number;
        inProgress: number;
        rejected: number;
      }
    >();

    for (const r of overallSummary.rows) {
      const name = r.contractor || "Unassigned";
      if (!map.has(name)) {
        map.set(name, {
          contractor: name,
          projects: 0,
          approved: 0,
          inProgress: 0,
          rejected: 0,
        });
      }
      const item = map.get(name)!;
      item.projects += 1;
      item.approved += r.lvl1ApprOnDate + r.lvl2ApprOnDate + r.lvl3ApprOnDate;
      item.rejected += r.lvl1RejOnDate + r.lvl2RejOnDate + r.lvl3RejOnDate;
      item.inProgress +=
        r.lvl1ProgressOnDate + r.lvl2ProgressOnDate + r.lvl3ProgressOnDate;
    }

    return Array.from(map.values())
      .filter((x) => x.approved + x.inProgress + x.rejected > 0)
      .sort(
        (a, b) =>
          b.approved +
          b.inProgress +
          b.rejected -
          (a.approved + a.inProgress + a.rejected)
      )
      .slice(0, 8);
  }, [overallSummary]);

  // ===== Chart 7: Sub-Category / Form Title Activity =====
  const formTitleData = useMemo(() => {
    const map = new Map<
      string,
      {
        fullTitle: string;
        shortTitle: string;
        approved: number;
        submitted: number;
        rejected: number;
        total: number;
      }
    >();

    for (const e of entries) {
      const title = e["Sub-Category / Form Title"] || "Unspecified";
      if (!map.has(title)) {
        map.set(title, {
          fullTitle: title,
          shortTitle:
            FORM_SHORT_LABELS[title] ??
            (title.length > 18 ? `${title.slice(0, 16)}…` : title),
          approved: 0,
          submitted: 0,
          rejected: 0,
          total: 0,
        });
      }
      const item = map.get(title)!;
      item.total += 1;
      const act = (e["Action (Approved / Rejected)"] || "").toLowerCase();
      if (act === "approved") item.approved += 1;
      else if (act === "rejected") item.rejected += 1;
      else if (act.includes("submitted")) item.submitted += 1;
    }

    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [entries]);

  // ===== Chart 8: Cumulative Workflow Growth Curve =====
  const cumulativeTrendData = useMemo(() => {
    const out: {
      date: string;
      cumApproved: number;
      cumSubmitted: number;
      cumRejected: number;
    }[] = [];
    let runAppr = 0;
    let runSub = 0;
    let runRej = 0;
    for (const d of dailyTrendData) {
      runAppr += d.approved;
      runSub += d.submitted;
      runRej += d.rejected;
      out.push({
        date: d.date,
        cumApproved: runAppr,
        cumSubmitted: runSub,
        cumRejected: runRej,
      });
    }
    return out;
  }, [dailyTrendData]);

  // ===== Highlight Insight Cards =====
  const insights = useMemo(() => {
    const closureRate = kpis.totalCreated
      ? Math.round((kpis.finalL3Approvals / kpis.totalCreated) * 100)
      : 0;
    const topContractor =
      [...contractorData].sort((a, b) => b.approved - a.approved)[0] ?? null;
    const topPmc = pmcData[0] ?? null;
    const topIssueCat =
      [...categoryData].sort((a, b) => b.issues - a.issues)[0] ?? null;
    return { closureRate, topContractor, topPmc, topIssueCat };
  }, [kpis, contractorData, pmcData, categoryData]);

  if (loading) {
    return (
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-xl border border-slate-200 bg-white"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-[250px] animate-pulse rounded-xl border border-slate-200 bg-white"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="h-72 animate-pulse rounded-xl border border-slate-200 bg-white lg:col-span-7" />
          <div className="h-72 animate-pulse rounded-xl border border-slate-200 bg-white lg:col-span-5" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Row 1: 5 Executive KPI Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <MetricCard
          label="Total Projects"
          value={kpis.totalProjects}
          badge={`${kpis.activeProjects} Active (${kpis.activePct}%)`}
          icon={<Building2 className="h-4 w-4" />}
          accent="border-l-[#8B1E3F]"
          iconTone="bg-[#8B1E3F]/10 text-[#8B1E3F]"
          valueTone="text-[#8B1E3F]"
        />
        <MetricCard
          label="Forms Created"
          value={kpis.totalCreated}
          badge={`${kpis.totalEntries} workflow events`}
          icon={<FilePlus2 className="h-4 w-4" />}
          accent="border-l-blue-600"
          iconTone="bg-blue-50 text-blue-700"
          valueTone="text-blue-700"
        />
        <MetricCard
          label="Total Approvals"
          value={kpis.totalApprovals}
          badge={`${kpis.finalL3Approvals} final APCRDA (L3)`}
          icon={<FileCheck2 className="h-4 w-4" />}
          accent="border-l-emerald-600"
          iconTone="bg-emerald-50 text-emerald-700"
          valueTone="text-emerald-700"
        />
        <MetricCard
          label="Rejections & Issues"
          value={kpis.totalRejections}
          badge={`${kpis.totalIssues} issues · ${kpis.rejectionRate}% rej.`}
          icon={<XCircle className="h-4 w-4" />}
          accent="border-l-red-600"
          iconTone="bg-red-50 text-red-600"
          valueTone="text-red-600"
        />
        <MetricCard
          label="Pending Closure"
          value={kpis.totalPending}
          badge={`${kpis.submittedCount} submitted logs`}
          icon={<Clock className="h-4 w-4" />}
          accent="border-l-amber-500"
          iconTone="bg-amber-50 text-amber-700"
          valueTone="text-amber-700"
        />
      </div>

      {/* Row 2: 6 Category Lifecycle Donut Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {lifecycleCards.map((card) => (
          <CategoryLifecycleCard key={card.title} {...card} />
        ))}
      </div>

      {/* Row 2: Daily Activity Velocity + 3-Tier Approval Funnel */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <PanelCard
          className="lg:col-span-7"
          title="Daily Workflow Activity & Issues Trend"
          subtitle="Chronological Approved, Submitted, Rejected actions & Issues Raised"
          icon={<TrendingUp className="h-4 w-4 text-[#8B1E3F]" />}
        >
          {dailyTrendData.length === 0 ? (
            <EmptyPanel message="No workflow activity available." />
          ) : (
            <ChartContainer
              config={trendConfig}
              className="aspect-auto h-[240px] w-full"
            >
              <ComposedChart
                data={dailyTrendData}
                margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#E2E8F0"
                />
                <XAxis
                  dataKey="date"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: "#64748B" }}
                />
                <YAxis
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: "#64748B" }}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent />} />
                <Bar
                  dataKey="approved"
                  stackId="a"
                  fill="var(--color-approved)"
                  barSize={24}
                />
                <Bar
                  dataKey="submitted"
                  stackId="a"
                  fill="var(--color-submitted)"
                  barSize={24}
                />
                <Bar
                  dataKey="rejected"
                  stackId="a"
                  fill="var(--color-rejected)"
                  radius={[4, 4, 0, 0]}
                  barSize={24}
                />
                <Line
                  type="monotone"
                  dataKey="issues"
                  stroke="var(--color-issues)"
                  strokeWidth={2.2}
                  dot={{ r: 3.5, fill: "#D97706" }}
                />
              </ComposedChart>
            </ChartContainer>
          )}
        </PanelCard>

        <PanelCard
          className="lg:col-span-5"
          title="3-Tier Approval Funnel"
          subtitle="Level-wise status across PMC, PGMC & APCRDA"
          icon={<Layers className="h-4 w-4 text-[#8B1E3F]" />}
        >
          {levelData.every(
            (d) => d.approved + d.inProgress + d.rejected === 0
          ) ? (
            <EmptyPanel message="No level-wise actions recorded." />
          ) : (
            <ChartContainer
              config={levelConfig}
              className="aspect-auto h-[240px] w-full"
            >
              <BarChart
                data={levelData}
                margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#E2E8F0"
                />
                <XAxis
                  dataKey="level"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: "#334155", fontWeight: 600 }}
                />
                <YAxis
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: "#64748B" }}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent />} />
                <Bar
                  dataKey="approved"
                  fill="var(--color-approved)"
                  radius={[4, 4, 0, 0]}
                  barSize={22}
                />
                <Bar
                  dataKey="inProgress"
                  fill="var(--color-inProgress)"
                  radius={[4, 4, 0, 0]}
                  barSize={22}
                />
                <Bar
                  dataKey="rejected"
                  fill="var(--color-rejected)"
                  radius={[4, 4, 0, 0]}
                  barSize={22}
                />
              </BarChart>
            </ChartContainer>
          )}
        </PanelCard>
      </div>

      {/* Row 3: E&S Category Donut + Top Active Projects + PMC Performance */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <PanelCard
          className="lg:col-span-4"
          title="Safeguard Category Distribution"
          subtitle="Entries & flagged issues by E&S category"
          icon={<PieChartIcon className="h-4 w-4 text-[#8B1E3F]" />}
        >
          {categoryData.length === 0 ? (
            <EmptyPanel message="No category records available." />
          ) : (
            <div className="flex flex-col gap-2.5">
              <div className="relative">
                <ChartContainer
                  config={categoryChartConfig}
                  className="aspect-auto h-[180px] w-full"
                >
                  <PieChart>
                    <ChartTooltip
                      content={
                        <ChartTooltipContent
                          nameKey="name"
                          formatter={(value, name, item) => (
                            <div className="flex w-full items-center justify-between gap-3">
                              <span className="text-slate-600">{name}</span>
                              <span className="font-mono font-semibold text-slate-900">
                                {value} ({item?.payload?.pct ?? 0}%)
                              </span>
                            </div>
                          )}
                        />
                      }
                    />
                    <Pie
                      data={categoryData}
                      dataKey="count"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={74}
                      paddingAngle={3}
                      stroke="#FFFFFF"
                      strokeWidth={2}
                    >
                      {categoryData.map((c) => (
                        <Cell key={c.name} fill={c.fill} />
                      ))}
                    </Pie>
                  </PieChart>
                </ChartContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-xl font-bold text-slate-800">
                    {entries.length}
                  </span>
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                    Total Logs
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {categoryData.map((c) => (
                  <div
                    key={c.name}
                    className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/70 px-2.5 py-1.5 text-[11px]"
                  >
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-sm"
                        style={{ backgroundColor: c.fill }}
                      />
                      <span className="truncate font-medium text-slate-700">
                        {c.name}
                      </span>
                    </span>
                    <span className="ml-1 shrink-0 font-mono font-bold text-slate-800">
                      {c.count}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </PanelCard>

        <PanelCard
          className="lg:col-span-4"
          title="Top Active Projects"
          subtitle="Highest overall form & approval volume"
          icon={<Activity className="h-4 w-4 text-[#8B1E3F]" />}
        >
          {topProjectsData.length === 0 ? (
            <EmptyPanel message="No active project activity." />
          ) : (
            <ChartContainer
              config={projectConfig}
              className="aspect-auto h-[250px] w-full"
            >
              <BarChart
                data={topProjectsData}
                layout="vertical"
                margin={{ top: 4, right: 12, left: 4, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  horizontal={false}
                  stroke="#E2E8F0"
                />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 10, fill: "#64748B" }}
                />
                <YAxis
                  type="category"
                  dataKey="project"
                  width={82}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: "#334155" }}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent />} />
                <Bar
                  dataKey="approved"
                  stackId="p"
                  fill="var(--color-approved)"
                  barSize={15}
                />
                <Bar
                  dataKey="inProgress"
                  stackId="p"
                  fill="var(--color-inProgress)"
                  barSize={15}
                />
                <Bar
                  dataKey="rejected"
                  stackId="p"
                  fill="var(--color-rejected)"
                  radius={[0, 4, 4, 0]}
                  barSize={15}
                />
              </BarChart>
            </ChartContainer>
          )}
        </PanelCard>

        <PanelCard
          className="lg:col-span-4"
          title="PMC Compliance Performance"
          subtitle="Approved, pending & rejected forms by PMC"
          icon={<ShieldCheck className="h-4 w-4 text-[#8B1E3F]" />}
        >
          {pmcData.length === 0 ? (
            <EmptyPanel message="No PMC activity recorded." />
          ) : (
            <ChartContainer
              config={pmcConfig}
              className="aspect-auto h-[250px] w-full"
            >
              <BarChart
                data={pmcData}
                layout="vertical"
                margin={{ top: 4, right: 12, left: 4, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  horizontal={false}
                  stroke="#E2E8F0"
                />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 10, fill: "#64748B" }}
                />
                <YAxis
                  type="category"
                  dataKey="pmc"
                  width={96}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: "#334155" }}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent />} />
                <Bar
                  dataKey="approved"
                  stackId="m"
                  fill="var(--color-approved)"
                  barSize={15}
                />
                <Bar
                  dataKey="pending"
                  stackId="m"
                  fill="var(--color-pending)"
                  barSize={15}
                />
                <Bar
                  dataKey="rejected"
                  stackId="m"
                  fill="var(--color-rejected)"
                  radius={[0, 4, 4, 0]}
                  barSize={15}
                />
              </BarChart>
            </ChartContainer>
          )}
        </PanelCard>
      </div>

      {/* Row 4: Contractor Performance + Form Title Breakdown + Cumulative Growth */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <PanelCard
          className="lg:col-span-4"
          title="Contractor Compliance Activity"
          subtitle="Approved, in-progress & rejected forms by contractor"
          icon={<Briefcase className="h-4 w-4 text-[#8B1E3F]" />}
        >
          {contractorData.length === 0 ? (
            <EmptyPanel message="No contractor activity recorded." />
          ) : (
            <ChartContainer
              config={projectConfig}
              className="aspect-auto h-[250px] w-full"
            >
              <BarChart
                data={contractorData}
                layout="vertical"
                margin={{ top: 4, right: 12, left: 4, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  horizontal={false}
                  stroke="#E2E8F0"
                />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 10, fill: "#64748B" }}
                />
                <YAxis
                  type="category"
                  dataKey="contractor"
                  width={84}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: "#334155" }}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent />} />
                <Bar
                  dataKey="approved"
                  stackId="c"
                  fill="var(--color-approved)"
                  barSize={15}
                />
                <Bar
                  dataKey="inProgress"
                  stackId="c"
                  fill="var(--color-inProgress)"
                  barSize={15}
                />
                <Bar
                  dataKey="rejected"
                  stackId="c"
                  fill="var(--color-rejected)"
                  radius={[0, 4, 4, 0]}
                  barSize={15}
                />
              </BarChart>
            </ChartContainer>
          )}
        </PanelCard>

        <PanelCard
          className="lg:col-span-4"
          title="Activity by E&S Form Type"
          subtitle="Submissions, approvals & rejections per form title"
          icon={<FileText className="h-4 w-4 text-[#8B1E3F]" />}
        >
          {formTitleData.length === 0 ? (
            <EmptyPanel message="No form activity recorded." />
          ) : (
            <ChartContainer
              config={trendConfig}
              className="aspect-auto h-[250px] w-full"
            >
              <BarChart
                data={formTitleData}
                layout="vertical"
                margin={{ top: 4, right: 12, left: 4, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  horizontal={false}
                  stroke="#E2E8F0"
                />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 10, fill: "#64748B" }}
                />
                <YAxis
                  type="category"
                  dataKey="shortTitle"
                  width={102}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: "#334155" }}
                />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      labelFormatter={(_, payload) =>
                        payload?.[0]?.payload?.fullTitle ?? ""
                      }
                    />
                  }
                />
                <ChartLegend content={<ChartLegendContent />} />
                <Bar
                  dataKey="approved"
                  stackId="f"
                  fill="var(--color-approved)"
                  barSize={15}
                />
                <Bar
                  dataKey="submitted"
                  stackId="f"
                  fill="var(--color-submitted)"
                  barSize={15}
                />
                <Bar
                  dataKey="rejected"
                  stackId="f"
                  fill="var(--color-rejected)"
                  radius={[0, 4, 4, 0]}
                  barSize={15}
                />
              </BarChart>
            </ChartContainer>
          )}
        </PanelCard>

        <PanelCard
          className="lg:col-span-4"
          title="Cumulative Workflow Growth"
          subtitle={
            minDate && maxDate
              ? `Running totals (${formatShortDate(minDate)} – ${formatShortDate(maxDate)})`
              : "Running cumulative approvals & submissions"
          }
          icon={<AreaChartIcon className="h-4 w-4 text-[#8B1E3F]" />}
        >
          {cumulativeTrendData.length === 0 ? (
            <EmptyPanel message="No cumulative trend data." />
          ) : (
            <ChartContainer
              config={cumulativeConfig}
              className="aspect-auto h-[250px] w-full"
            >
              <AreaChart
                data={cumulativeTrendData}
                margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#E2E8F0"
                />
                <XAxis
                  dataKey="date"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 10, fill: "#64748B" }}
                />
                <YAxis
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 10, fill: "#64748B" }}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent />} />
                <Area
                  type="monotone"
                  dataKey="cumSubmitted"
                  stroke="var(--color-cumSubmitted)"
                  fill="var(--color-cumSubmitted)"
                  fillOpacity={0.14}
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="cumApproved"
                  stroke="var(--color-cumApproved)"
                  fill="var(--color-cumApproved)"
                  fillOpacity={0.18}
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="cumRejected"
                  stroke="var(--color-cumRejected)"
                  fill="var(--color-cumRejected)"
                  fillOpacity={0.12}
                  strokeWidth={2}
                />
              </AreaChart>
            </ChartContainer>
          )}
        </PanelCard>
      </div>

      {/* Row 5: 4 Executive Insight Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              L3 Final Closure Rate
            </span>
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-emerald-50 text-emerald-700">
              <Award className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2">
            <div className="flex items-baseline justify-between">
              <span className="text-xl font-bold text-emerald-700 tabular-nums">
                {insights.closureRate}%
              </span>
              <span className="text-[11px] text-slate-500">
                {kpis.finalL3Approvals} / {kpis.totalCreated} forms
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-emerald-600 transition-all"
                style={{ width: `${Math.min(100, insights.closureRate)}%` }}
              />
            </div>
          </div>
        </div>

        <InsightCard
          label="Top Contractor (Approvals)"
          headline={insights.topContractor?.contractor ?? "—"}
          detail={
            insights.topContractor
              ? `${insights.topContractor.approved} approvals across ${insights.topContractor.projects} projects`
              : "No contractor approvals yet"
          }
          icon={<Briefcase className="h-4 w-4" />}
          iconTone="bg-blue-50 text-blue-700"
        />

        <InsightCard
          label="Highest Volume PMC"
          headline={insights.topPmc?.pmc ?? "—"}
          detail={
            insights.topPmc
              ? `${insights.topPmc.approved} approved · ${insights.topPmc.pending} pending`
              : "No PMC activity yet"
          }
          icon={<ShieldCheck className="h-4 w-4" />}
          iconTone="bg-[#8B1E3F]/10 text-[#8B1E3F]"
        />

        <InsightCard
          label="Primary Issue Driver"
          headline={insights.topIssueCat?.name ?? "—"}
          detail={
            insights.topIssueCat
              ? `${insights.topIssueCat.issues} issues across ${insights.topIssueCat.count} entries`
              : "No issues raised"
          }
          icon={<AlertTriangle className="h-4 w-4" />}
          iconTone="bg-amber-50 text-amber-700"
        />
      </div>
    </div>
  );
}

function MetricCard({
  label,
  value,
  badge,
  icon,
  accent,
  iconTone,
  valueTone,
}: {
  label: string;
  value: number;
  badge: string;
  icon: React.ReactNode;
  accent: string;
  iconTone: string;
  valueTone: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col justify-between rounded-xl border border-slate-200 border-l-4 bg-white p-3.5 shadow-sm transition hover:shadow-md",
        accent
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
          {label}
        </span>
        <span
          className={cn(
            "grid h-7 w-7 shrink-0 place-items-center rounded-lg",
            iconTone
          )}
        >
          {icon}
        </span>
      </div>
      <div className="mt-2">
        <p className={cn("text-2xl font-bold leading-none tabular-nums", valueTone)}>
          {value.toLocaleString()}
        </p>
        <p className="mt-1.5 truncate text-[11px] font-medium text-slate-500">
          {badge}
        </p>
      </div>
    </div>
  );
}

function PanelCard({
  title,
  subtitle,
  icon,
  action,
  className,
  children,
}: {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className={cn(
        "flex flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-sm",
        className
      )}
    >
      <div className="mb-3 flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
        <div className="flex min-w-0 items-center gap-2">
          {icon}
          <div className="min-w-0">
            <h3 className="truncate text-sm font-bold text-slate-800">{title}</h3>
            <p className="truncate text-[11px] text-slate-500">{subtitle}</p>
          </div>
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      <div className="flex-1">{children}</div>
    </section>
  );
}

function EmptyPanel({ message }: { message: string }) {
  return (
    <div className="grid h-[220px] place-items-center rounded-lg border border-dashed border-slate-200 bg-slate-50/50 p-4 text-center text-xs text-slate-400">
      {message}
    </div>
  );
}

function InsightCard({
  label,
  headline,
  detail,
  icon,
  iconTone,
}: {
  label: string;
  headline: string;
  detail: string;
  icon: React.ReactNode;
  iconTone: string;
}) {
  return (
    <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
          {label}
        </span>
        <span
          className={cn(
            "grid h-7 w-7 shrink-0 place-items-center rounded-lg",
            iconTone
          )}
        >
          {icon}
        </span>
      </div>
      <div className="mt-2">
        <p className="truncate text-base font-bold text-slate-800">
          {headline}
        </p>
        <p className="mt-1 truncate text-[11px] text-slate-500">{detail}</p>
      </div>
    </div>
  );
}

interface LifecycleCardProps {
  title: string;
  created: number;
  pending: number;
  pmc: number;
  pgmc: number;
  crda: number;
  approved: number;
  rejected: number;
}

function CategoryLifecycleCard({
  title,
  created,
  pending,
  pmc,
  pgmc,
  crda,
  approved,
  rejected,
}: LifecycleCardProps) {
  const segments = [
    { name: "PMC", value: pmc, color: "#67B3AD" },
    { name: "PGMC", value: pgmc, color: "#F28E2B" },
    { name: "CRDA", value: crda, color: "#59A14F" },
    { name: "Approved", value: approved, color: "#4A76A8" },
    { name: "Rejected", value: rejected, color: "#E15759" },
  ];

  const nonZero = segments.filter((s) => s.value > 0);
  const chartData =
    nonZero.length > 0
      ? nonZero
      : [{ name: "Empty", value: 1, color: "#E2E8F0" }];

  return (
    <div className="flex flex-col justify-between rounded-xl border border-slate-200/90 bg-white p-3 shadow-sm">
      {/* Card Header */}
      <div className="border-b border-dotted border-slate-200 pb-2">
        <h3 className="truncate text-[12px] font-bold text-slate-800">
          {title}
        </h3>
      </div>

      {/* Donut Ring with Centered "X Created" */}
      <div className="relative mx-auto my-2 h-[126px] w-[136px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={37}
              outerRadius={54}
              startAngle={90}
              endAngle={-270}
              paddingAngle={nonZero.length > 1 ? 2 : 0}
              stroke="#FFFFFF"
              strokeWidth={1.5}
            >
              {chartData.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Pie>
            {nonZero.length > 0 && (
              <Tooltip
                formatter={(value: number, name: string) => {
                  const pct =
                    created > 0 ? ((value / created) * 100).toFixed(2) : "0.00";
                  return [`${value.toLocaleString()} (${pct}%)`, name];
                }}
                contentStyle={{
                  fontSize: "11px",
                  fontWeight: 600,
                  borderRadius: "8px",
                  border: "1px solid #E2E8F0",
                  padding: "5px 10px",
                  boxShadow: "0 4px 14px rgba(0,0,0,0.1)",
                }}
              />
            )}
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center leading-tight">
          <span className="text-[15px] font-extrabold tabular-nums text-slate-900">
            {created.toLocaleString()}
          </span>
          <span className="text-[10.5px] font-bold text-slate-700">
            Created
          </span>
        </div>
      </div>

      {/* Compact Dot Legend */}
      <div className="mb-2.5 flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-[9.5px] text-slate-600">
        {segments.map((s) => (
          <span key={s.name} className="inline-flex items-center gap-1">
            <span
              className="h-1.5 w-1.5 shrink-0 rounded-full"
              style={{ backgroundColor: s.color }}
            />
            <span className="whitespace-nowrap">
              {s.name}:{" "}
              <strong className="font-semibold tabular-nums text-slate-800">
                {s.value}
              </strong>
            </span>
          </span>
        ))}
      </div>

      {/* Bottom Orange-Bordered PENDING Box */}
      <div className="rounded-lg border border-[#F28E2B] bg-white px-2 py-1.5 text-center">
        <p className="text-[9px] font-bold uppercase tracking-wider text-slate-700">
          PENDING
        </p>
        <p className="mt-0.5 text-base font-extrabold leading-tight tabular-nums text-[#7C2D12]">
          {pending.toLocaleString()}
        </p>
      </div>
    </div>
  );
}

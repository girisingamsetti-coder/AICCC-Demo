"use client";

import { Fragment, useMemo } from "react";
import {
  Building2,
  FileCheck2,
  FilePlus2,
  XCircle,
  Clock,
  TrendingUp,
  Layers,
  PieChart as PieChartIcon,
  Timer,
  ShieldCheck,
  Briefcase,
  FileText,
} from "lucide-react";
import {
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
import { differenceInCalendarDays, format, parseISO, isValid } from "date-fns";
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

const pmcConfig = {
  approved: { label: "Approved", color: "#059669" },
  pending: { label: "Pending", color: "#D97706" },
  rejected: { label: "Rejected", color: "#DC2626" },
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

type FormStage = "pmc" | "pgmc" | "apcrda" | "approved" | "rejected";

/** Classify a form's latest workflow log into its active review tier or terminal state. */
function classifyFormStage(last: EntryLogRow): FormStage {
  const lv = last["Action Level"] || "";
  const act = (last["Action (Approved / Rejected)"] || "").toLowerCase();
  if (act === "rejected") return "rejected";
  if (act === "approved" && lv === "Level 3") return "approved";
  if (act.includes("submitted") && lv === "Level 1") return "pmc";
  if (
    (act === "approved" && lv === "Level 1") ||
    (act.includes("submitted") && lv === "Level 2")
  ) {
    return "pgmc";
  }
  return "apcrda";
}

export function SummaryAnalytics({
  projects,
  entries,
  overallSummary,
  loading = false,
}: SummaryAnalyticsProps) {
  // ===== Latest entry per unique form (shared by lifecycle cards & top KPIs) =====
  const latestPerForm = useMemo(() => {
    const forms = new Map<string, EntryLogRow[]>();
    for (const e of entries) {
      const k = `${e["Project Name"]}||${e["Form ID"] || ""}`;
      if (!forms.has(k)) forms.set(k, []);
      forms.get(k)!.push(e);
    }

    const out: EntryLogRow[] = [];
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
      out.push(sorted[sorted.length - 1]);
    }
    return out;
  }, [entries]);

  // ===== Top 5 Category Lifecycle Donut Cards (OHS, Road Safety, Environment, Social Legacy, Social) =====
  const lifecycleCards = useMemo(() => {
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
        const stage = classifyFormStage(last);
        if (stage === "rejected") rejected += 1;
        else if (stage === "approved") approved += 1;
        else if (stage === "pmc") pmc += 1;
        else if (stage === "pgmc") pgmc += 1;
        else crda += 1;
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
      buildCard("OHS", (e) => e.Category === "OHS"),
      buildCard("Road Safety", (e) => e.Category === "Road Safety"),
      buildCard("Environment", (e) => e.Category === "Environment"),
      buildCard(
        "Social Legacy",
        (e) =>
          e.Category === "Social" && e["Reporting Month"] === "November - 2026"
      ),
      buildCard("Social", (e) => e.Category === "Social"),
    ];
  }, [latestPerForm]);

  // ===== Top Executive KPIs (All Data) =====
  const kpis = useMemo(() => {
    const totalProjects = projects.length;
    const completedProjects =
      overallSummary?.rows.filter((r) => r.cumCreated > 0 && r.cumPending <= 0)
        .length ?? 0;
    const inProgressProjects = Math.max(0, totalProjects - completedProjects);

    let pendingPmc = 0;
    let pendingPgmc = 0;
    let pendingApcrda = 0;
    for (const last of latestPerForm) {
      const stage = classifyFormStage(last);
      if (stage === "pmc") pendingPmc += 1;
      else if (stage === "pgmc") pendingPgmc += 1;
      else if (stage === "apcrda") pendingApcrda += 1;
    }

    const t = overallSummary?.total;
    const totalCreated = t?.cum_created ?? 0;
    const totalApprovals = t?.cum_all_appr ?? 0;
    const totalRejections = t?.cum_all_rej ?? 0;
    const totalPending = Math.max(0, t?.cum_pending ?? 0);

    return {
      totalProjects,
      inProgressProjects,
      completedProjects,
      totalCreated,
      submittedPmc: t?.l1p ?? 0,
      submittedPgmc: t?.l2p ?? 0,
      submittedApcrda: t?.l3p ?? 0,
      totalApprovals,
      apprPmc: t?.l1a ?? 0,
      apprPgmc: t?.l2a ?? 0,
      apprApcrda: t?.l3a ?? 0,
      totalRejections,
      rejPmc: t?.l1r ?? 0,
      rejPgmc: t?.l2r ?? 0,
      rejApcrda: t?.l3r ?? 0,
      totalPending,
      pendingPmc,
      pendingPgmc,
      pendingApcrda,
    };
  }, [projects.length, latestPerForm, overallSummary]);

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

  // ===== Chart 4: Approval Timeline Analysis =====
  const turnaroundStats = useMemo(() => {
    const buckets = [
      { axis: "Same day", label: "Same Day", count: 0, fill: "#059669" },
      { axis: "1-5d", label: "1-5 Days", count: 0, fill: "#2563EB" },
      { axis: "6-10d", label: "6-10 Days", count: 0, fill: "#D97706" },
      { axis: "10-15d", label: "10-15 Days", count: 0, fill: "#EA580C" },
      { axis: ">15d", label: "More than 15 Days", count: 0, fill: "#DC2626" },
    ];
    const levelTotals: Record<string, { days: number; count: number }> = {
      "Level 1": { days: 0, count: 0 },
      "Level 2": { days: 0, count: 0 },
      "Level 3": { days: 0, count: 0 },
    };
    let totalCount = 0;

    for (const e of entries) {
      const createdStr = e["Created Date"] || "";
      const actionStr = e["Action Date"] || "";
      if (!createdStr || !actionStr) continue;
      const created = parseISO(createdStr);
      const action = parseISO(actionStr);
      if (!isValid(created) || !isValid(action)) continue;

      const diff = Math.max(0, differenceInCalendarDays(action, created));
      totalCount += 1;

      if (diff === 0) {
        buckets[0].count += 1;
      } else if (diff <= 5) {
        buckets[1].count += 1;
      } else if (diff <= 10) {
        buckets[2].count += 1;
      } else if (diff <= 15) {
        buckets[3].count += 1;
      } else {
        buckets[4].count += 1;
      }

      const lv = e["Action Level"] || "";
      if (levelTotals[lv]) {
        levelTotals[lv].days += diff;
        levelTotals[lv].count += 1;
      }
    }

    const tiers = [
      { label: "PMC (L1)", key: "Level 1" },
      { label: "PGMC (L2)", key: "Level 2" },
      { label: "APCRDA (L3)", key: "Level 3" },
    ].map((t) => {
      const stat = levelTotals[t.key];
      return {
        label: t.label,
        avg: stat.count > 0 ? `${(stat.days / stat.count).toFixed(1)}d` : "—",
      };
    });

    return {
      total: totalCount,
      buckets: buckets.map((b) => ({
        ...b,
        pct: totalCount > 0 ? Math.round((b.count / totalCount) * 100) : 0,
      })),
      tiers,
    };
  }, [entries]);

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
      );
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
        pending: number;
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
          pending: 0,
          rejected: 0,
        });
      }
      const item = map.get(name)!;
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
      );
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
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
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
          legend={[
            { label: "In Progress", value: kpis.inProgressProjects, color: "#2563EB" },
            { label: "Completed", value: kpis.completedProjects, color: "#059669" },
          ]}
          icon={<Building2 className="h-4 w-4" />}
          accent="border-l-[#8B1E3F]"
          iconTone="bg-[#8B1E3F]/10 text-[#8B1E3F]"
          valueTone="text-[#8B1E3F]"
        />
        <MetricCard
          label="Forms Submitted"
          value={kpis.totalCreated}
          legend={[
            { label: "PMC", value: kpis.submittedPmc, color: "#67B3AD" },
            { label: "PGMC", value: kpis.submittedPgmc, color: "#F28E2B" },
            { label: "APCRDA", value: kpis.submittedApcrda, color: "#59A14F" },
          ]}
          icon={<FilePlus2 className="h-4 w-4" />}
          accent="border-l-blue-600"
          iconTone="bg-blue-50 text-blue-700"
          valueTone="text-blue-700"
        />
        <MetricCard
          label="Approvals"
          value={kpis.totalApprovals}
          legend={[
            { label: "PMC", value: kpis.apprPmc, color: "#67B3AD" },
            { label: "PGMC", value: kpis.apprPgmc, color: "#F28E2B" },
            { label: "APCRDA", value: kpis.apprApcrda, color: "#59A14F" },
          ]}
          icon={<FileCheck2 className="h-4 w-4" />}
          accent="border-l-emerald-600"
          iconTone="bg-emerald-50 text-emerald-700"
          valueTone="text-emerald-700"
        />
        <MetricCard
          label="Rejections"
          value={kpis.totalRejections}
          legend={[
            { label: "PMC", value: kpis.rejPmc, color: "#67B3AD" },
            { label: "PGMC", value: kpis.rejPgmc, color: "#F28E2B" },
            { label: "APCRDA", value: kpis.rejApcrda, color: "#59A14F" },
          ]}
          icon={<XCircle className="h-4 w-4" />}
          accent="border-l-red-600"
          iconTone="bg-red-50 text-red-600"
          valueTone="text-red-600"
        />
        <MetricCard
          label="Pending"
          value={kpis.totalPending}
          legend={[
            { label: "PMC", value: kpis.pendingPmc, color: "#67B3AD" },
            { label: "PGMC", value: kpis.pendingPgmc, color: "#F28E2B" },
            { label: "APCRDA", value: kpis.pendingApcrda, color: "#59A14F" },
          ]}
          icon={<Clock className="h-4 w-4" />}
          accent="border-l-amber-500"
          iconTone="bg-amber-50 text-amber-700"
          valueTone="text-amber-700"
        />
      </div>

      {/* Row 2: 5 Category Lifecycle Donut Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {lifecycleCards.map((card) => (
          <CategoryLifecycleCard key={card.title} {...card} />
        ))}
      </div>

      {/* Row 3: Form Category + 3-Tier Approval Funnel + Approval Timeline */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <PanelCard
          className="lg:col-span-4"
          title="Form Category"
          icon={<PieChartIcon className="h-4 w-4 text-[#8B1E3F]" />}
        >
          {categoryData.length === 0 ? (
            <EmptyPanel message="No category records available." />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-2">
              <div className="relative w-full">
                <ChartContainer
                  config={categoryChartConfig}
                  className="aspect-auto h-[168px] w-full"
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
                      cornerRadius={categoryData.length > 1 ? 5 : 0}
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

              <div className="mx-auto grid w-fit grid-cols-[auto_auto_auto] items-center gap-x-3 gap-y-1.5 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2 text-[11px]">
                {categoryData.map((c) => (
                  <Fragment key={c.name}>
                    <span className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: c.fill }}
                      />
                      <span className="font-semibold text-slate-700">
                        {c.name}
                      </span>
                    </span>
                    <span className="font-mono text-[10.5px] font-bold tabular-nums text-slate-800">
                      {c.count}{" "}
                      <span className="font-normal text-slate-500">
                        ({c.pct}%)
                      </span>
                    </span>
                    {c.issues > 0 ? (
                      <span className="justify-self-end rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-amber-800">
                        {c.issues} {c.issues === 1 ? "issue" : "issues"}
                      </span>
                    ) : (
                      <span />
                    )}
                  </Fragment>
                ))}
              </div>
            </div>
          )}
        </PanelCard>

        <PanelCard
          className="lg:col-span-4"
          title="3-Tier Approval Funnel"
          icon={<Layers className="h-4 w-4 text-[#8B1E3F]" />}
        >
          {levelData.every(
            (d) => d.approved + d.inProgress + d.rejected === 0
          ) ? (
            <EmptyPanel message="No level-wise actions recorded." />
          ) : (
            <div className="flex h-full flex-col justify-between gap-2.5">
              <div className="flex flex-col gap-2.5">
                {(() => {
                  const maxStageTotal = Math.max(
                    1,
                    ...levelData.map(
                      (x) => x.approved + x.inProgress + x.rejected
                    )
                  );
                  return levelData.map((d, idx) => {
                    const total = d.approved + d.inProgress + d.rejected;
                    const widthPct = Math.max(
                      18,
                      Math.round((total / maxStageTotal) * 100)
                    );
                    const apprRate = total
                      ? Math.round((d.approved / total) * 100)
                      : 0;
                    const apprW = total ? (d.approved / total) * 100 : 0;
                    const progW = total ? (d.inProgress / total) * 100 : 0;
                    const rejW = total ? (d.rejected / total) * 100 : 0;

                    return (
                      <div
                        key={d.level}
                        className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5"
                      >
                        <div className="mb-1.5 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="grid h-5 w-5 place-items-center rounded-full bg-[#8B1E3F]/10 text-[10px] font-bold text-[#8B1E3F]">
                              L{idx + 1}
                            </span>
                            <span className="text-xs font-bold text-slate-800">
                              {d.level}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 text-[11px]">
                            <span className="font-mono font-bold text-slate-700">
                              {total}
                            </span>
                            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                              {apprRate}% appr
                            </span>
                          </div>
                        </div>

                        <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200/70">
                          <div
                            className="flex h-full overflow-hidden rounded-full transition-all"
                            style={{ width: `${widthPct}%` }}
                          >
                            {apprW > 0 && (
                              <div
                                title={`Approved: ${d.approved}`}
                                className="h-full bg-emerald-600"
                                style={{ width: `${apprW}%` }}
                              />
                            )}
                            {progW > 0 && (
                              <div
                                title={`In Progress: ${d.inProgress}`}
                                className="h-full bg-blue-600"
                                style={{ width: `${progW}%` }}
                              />
                            )}
                            {rejW > 0 && (
                              <div
                                title={`Rejected: ${d.rejected}`}
                                className="h-full bg-red-600"
                                style={{ width: `${rejW}%` }}
                              />
                            )}
                          </div>
                        </div>

                        <div className="mt-1.5 flex items-center justify-between text-[10.5px] text-slate-500">
                          <span>
                            Approved:{" "}
                            <strong className="text-emerald-700">
                              {d.approved}
                            </strong>
                          </span>
                          <span>
                            In Progress:{" "}
                            <strong className="text-blue-700">
                              {d.inProgress}
                            </strong>
                          </span>
                          <span>
                            Rejected:{" "}
                            <strong className="text-red-600">
                              {d.rejected}
                            </strong>
                          </span>
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>

              <div className="flex items-center justify-center gap-4 text-[10.5px] text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <i className="inline-block h-2 w-2 rounded-full bg-emerald-600" />
                  Approved
                </span>
                <span className="inline-flex items-center gap-1">
                  <i className="inline-block h-2 w-2 rounded-full bg-blue-600" />
                  In Progress
                </span>
                <span className="inline-flex items-center gap-1">
                  <i className="inline-block h-2 w-2 rounded-full bg-red-600" />
                  Rejected
                </span>
              </div>
            </div>
          )}
        </PanelCard>

        <PanelCard
          className="lg:col-span-4"
          title="Approval Timeline"
          icon={<Timer className="h-4 w-4 text-[#8B1E3F]" />}
        >
          {turnaroundStats.total === 0 ? (
            <EmptyPanel message="No turnaround dates recorded." />
          ) : (
            <div className="flex h-full flex-col justify-between gap-2">
              <ResponsiveContainer width="100%" height={175}>
                <BarChart
                  data={turnaroundStats.buckets}
                  margin={{ top: 6, right: 6, left: -20, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#E2E8F0"
                  />
                  <XAxis
                    dataKey="axis"
                    interval={0}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 10, fill: "#334155" }}
                  />
                  <YAxis
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 10, fill: "#64748B" }}
                  />
                  <Tooltip<number, string>
                    labelFormatter={(_label, payload) =>
                      payload?.[0]?.payload?.label ?? ""
                    }
                    formatter={(value, _name, item) => [
                      `${value} logs (${item?.payload?.pct ?? 0}%)`,
                      "Count",
                    ]}
                    contentStyle={{
                      fontSize: "11px",
                      fontWeight: 600,
                      borderRadius: "8px",
                      border: "1px solid #E2E8F0",
                      padding: "5px 9px",
                      boxShadow: "0 4px 14px rgba(0,0,0,0.1)",
                    }}
                  />
                  <Bar dataKey="count" radius={6} barSize={24}>
                    {turnaroundStats.buckets.map((b) => (
                      <Cell key={b.label} fill={b.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>

              <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[10px] text-slate-600">
                {turnaroundStats.buckets.map((b) => (
                  <span key={b.label} className="inline-flex items-center gap-1">
                    <i
                      className="inline-block h-2 w-2 rounded-full"
                      style={{ backgroundColor: b.fill }}
                    />
                    <span>{b.label}</span>
                    <strong className="font-mono font-bold tabular-nums text-slate-800">
                      {b.count}
                    </strong>
                  </span>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-1.5 border-t border-slate-100 pt-2 text-center text-[10px]">
                {turnaroundStats.tiers.map((t) => (
                  <div
                    key={t.label}
                    className="rounded-md bg-slate-50 px-1.5 py-1"
                  >
                    <span className="block font-medium text-slate-500">
                      {t.label}
                    </span>
                    <strong className="font-mono font-bold tabular-nums text-slate-800">
                      {t.avg}
                    </strong>
                  </div>
                ))}
              </div>
            </div>
          )}
        </PanelCard>
      </div>

      {/* Row 4: Contractor Compliance Donuts + Form activity */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <PanelCard
          className="lg:col-span-6"
          title="Contractor Compliance"
          icon={<Briefcase className="h-4 w-4 text-[#8B1E3F]" />}
        >
          {contractorData.length === 0 ? (
            <EmptyPanel message="No contractor activity recorded." />
          ) : (
            <div className="grid h-full min-h-[290px] grid-cols-1 content-stretch gap-2 sm:grid-cols-2 md:grid-cols-3">
              {contractorData.map((c) => (
                <ContractorDonutTile
                  key={c.contractor}
                  contractor={c.contractor}
                  projects={c.projects}
                  approved={c.approved}
                  pending={c.pending}
                  rejected={c.rejected}
                />
              ))}
            </div>
          )}
        </PanelCard>

        <PanelCard
          className="lg:col-span-6"
          title="Form activity"
          icon={<FileText className="h-4 w-4 text-[#8B1E3F]" />}
        >
          {formTitleData.length === 0 ? (
            <EmptyPanel message="No form activity recorded." />
          ) : (
            <div className="flex h-full min-h-[290px] flex-col justify-between gap-2.5">
              {(() => {
                const maxFormTotal = Math.max(
                  1,
                  ...formTitleData.map((f) => f.total)
                );
                return formTitleData.map((f) => {
                  const barW = Math.max(
                    8,
                    Math.round((f.total / maxFormTotal) * 100)
                  );
                  const aW = f.total ? (f.approved / f.total) * 100 : 0;
                  const sW = f.total ? (f.submitted / f.total) * 100 : 0;
                  const rW = f.total ? (f.rejected / f.total) * 100 : 0;
                  return (
                    <div
                      key={f.fullTitle}
                      title={`${f.fullTitle}: ${f.approved} Approved · ${f.submitted} Submitted · ${f.rejected} Rejected`}
                      className="flex flex-col gap-1"
                    >
                      <span className="truncate text-[11px] font-semibold text-slate-700">
                        {f.shortTitle}
                      </span>
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <div className="h-2.5 min-w-[100px] flex-1 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="flex h-full overflow-hidden rounded-full"
                            style={{ width: `${barW}%` }}
                          >
                            {aW > 0 && (
                              <div
                                title={`Approved: ${f.approved}`}
                                className="h-full bg-emerald-600"
                                style={{ width: `${aW}%` }}
                              />
                            )}
                            {sW > 0 && (
                              <div
                                title={`Submitted: ${f.submitted}`}
                                className="h-full bg-blue-600"
                                style={{ width: `${sW}%` }}
                              />
                            )}
                            {rW > 0 && (
                              <div
                                title={`Rejected: ${f.rejected}`}
                                className="h-full bg-red-600"
                                style={{ width: `${rW}%` }}
                              />
                            )}
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2 text-[10px] text-slate-600">
                          <span className="inline-flex items-center gap-1">
                            <i className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-600" />
                            <span>Approved</span>
                            <strong className="font-mono tabular-nums text-emerald-700">
                              {f.approved}
                            </strong>
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <i className="inline-block h-1.5 w-1.5 rounded-full bg-blue-600" />
                            <span>Submitted</span>
                            <strong className="font-mono tabular-nums text-blue-700">
                              {f.submitted}
                            </strong>
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <i className="inline-block h-1.5 w-1.5 rounded-full bg-red-600" />
                            <span>Rejected</span>
                            <strong className="font-mono tabular-nums text-red-700">
                              {f.rejected}
                            </strong>
                          </span>
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums text-slate-800">
                            Total {f.total}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
          )}
        </PanelCard>
      </div>

      {/* Row 5: Daily Activity Velocity + PMC Compliance Performance */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <PanelCard
          className="lg:col-span-6"
          title="Daily Workflow Activity & Issues Trend"
          icon={<TrendingUp className="h-4 w-4 text-[#8B1E3F]" />}
        >
          {dailyTrendData.length === 0 ? (
            <EmptyPanel message="No workflow activity available." />
          ) : (
            <ChartContainer
              config={trendConfig}
              className="aspect-auto h-[255px] w-full"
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
                  radius={4}
                  barSize={24}
                />
                <Bar
                  dataKey="submitted"
                  stackId="a"
                  fill="var(--color-submitted)"
                  radius={4}
                  barSize={24}
                />
                <Bar
                  dataKey="rejected"
                  stackId="a"
                  fill="var(--color-rejected)"
                  radius={4}
                  barSize={24}
                />
                <Line
                  type="monotone"
                  dataKey="issues"
                  stroke="var(--color-issues)"
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  dot={{ r: 3.5, fill: "#D97706" }}
                />
              </ComposedChart>
            </ChartContainer>
          )}
        </PanelCard>

        <PanelCard
          className="lg:col-span-6"
          title="PMC Compliance Performance"
          icon={<ShieldCheck className="h-4 w-4 text-[#8B1E3F]" />}
        >
          {pmcData.length === 0 ? (
            <EmptyPanel message="No PMC activity recorded." />
          ) : (
            <div className="overflow-x-auto pb-1">
              <ChartContainer
                config={pmcConfig}
                className="aspect-auto h-[255px] w-full"
                style={{
                  minWidth:
                    pmcData.length > 11
                      ? `${pmcData.length * 44}px`
                      : undefined,
                }}
              >
                <BarChart
                  data={pmcData}
                  margin={{ top: 8, right: 8, left: -14, bottom: 16 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#E2E8F0"
                  />
                  <XAxis
                    dataKey="pmc"
                    tickLine={false}
                    axisLine={false}
                    interval={0}
                    angle={-25}
                    textAnchor="end"
                    height={46}
                    tick={{ fontSize: 10, fill: "#334155" }}
                  />
                  <YAxis
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 10, fill: "#64748B" }}
                  />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <ChartLegend content={<ChartLegendContent />} />
                  <Bar
                    dataKey="approved"
                    stackId="m"
                    fill="var(--color-approved)"
                    radius={4}
                    barSize={18}
                  />
                  <Bar
                    dataKey="pending"
                    stackId="m"
                    fill="var(--color-pending)"
                    radius={4}
                    barSize={18}
                  />
                  <Bar
                    dataKey="rejected"
                    stackId="m"
                    fill="var(--color-rejected)"
                    radius={4}
                    barSize={18}
                  />
                </BarChart>
              </ChartContainer>
            </div>
          )}
        </PanelCard>
      </div>
    </div>
  );
}

function MetricCard({
  label,
  value,
  legend,
  icon,
  accent,
  iconTone,
  valueTone,
}: {
  label: string;
  value: number;
  legend: { label: string; value: number; color: string }[];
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
        <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10.5px] text-slate-600">
          {legend.map((item) => (
            <span
              key={item.label}
              className="inline-flex items-center gap-1 whitespace-nowrap"
            >
              <i
                className="inline-block h-1.5 w-1.5 shrink-0 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              <span>{item.label}:</span>
              <strong className="font-mono font-bold tabular-nums text-slate-800">
                {item.value.toLocaleString()}
              </strong>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function PanelCard({
  title,
  icon,
  action,
  className,
  children,
}: {
  title: string;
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
          <h3 className="truncate text-sm font-bold text-slate-800">{title}</h3>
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
              cornerRadius={nonZero.length > 1 ? 4 : 0}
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

function ContractorDonutTile({
  contractor,
  projects,
  approved,
  pending,
  rejected,
}: {
  contractor: string;
  projects: number;
  approved: number;
  pending: number;
  rejected: number;
}) {
  const total = approved + pending + rejected;
  const pct = total > 0 ? Math.round((approved / total) * 100) : 0;

  const segments = [
    { name: "Approved", value: approved, color: "#059669" },
    { name: "Pending", value: pending, color: "#D97706" },
    { name: "Rejected", value: rejected, color: "#DC2626" },
  ];

  const nonZero = segments.filter((s) => s.value > 0);
  const chartData =
    nonZero.length > 0
      ? nonZero
      : [{ name: "Empty", value: 1, color: "#E2E8F0" }];

  return (
    <div
      title={`${contractor} (${projects} project${projects === 1 ? "" : "s"}): ${approved} Approved · ${pending} Pending · ${rejected} Rejected`}
      className="flex min-h-[96px] items-center gap-4 rounded-xl border border-slate-100 bg-slate-50/70 px-2 py-2.5 transition hover:border-[#8B1E3F]/25 hover:bg-white"
    >
      <div className="relative h-[70px] w-[70px] shrink-0">
        <PieChart width={70} height={70}>
          <Pie
            data={chartData}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={21}
            outerRadius={32}
            startAngle={90}
            endAngle={-270}
            paddingAngle={nonZero.length > 1 ? 3 : 0}
            cornerRadius={nonZero.length > 1 ? 4 : 0}
            stroke="#FFFFFF"
            strokeWidth={1.5}
            isAnimationActive={false}
          >
            {chartData.map((entry) => (
              <Cell key={entry.name} fill={entry.color} />
            ))}
          </Pie>
          {nonZero.length > 0 && (
            <Tooltip
              wrapperStyle={{ zIndex: 40 }}
              formatter={(value: number, name: string) => {
                const segPct =
                  total > 0 ? Math.round((value / total) * 100) : 0;
                return [`${value.toLocaleString()} (${segPct}%)`, name];
              }}
              contentStyle={{
                fontSize: "10.5px",
                fontWeight: 600,
                borderRadius: "8px",
                border: "1px solid #E2E8F0",
                padding: "4px 8px",
                boxShadow: "0 4px 14px rgba(0,0,0,0.1)",
              }}
            />
          )}
        </PieChart>
        <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-[11px] font-extrabold tabular-nums text-slate-800">
          {pct}%
        </span>
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="truncate text-[11px] font-bold text-slate-800">
          {contractor}
        </span>

        <div className="flex flex-col gap-1 text-[9px]">
          {segments.map((s) => (
            <div
              key={s.name}
              className="flex items-center gap-1 leading-tight"
            >
              <span className="flex min-w-0 items-center gap-1 text-slate-600">
                <i
                  className="inline-block h-1.5 w-1.5 shrink-0 rounded-full"
                  style={{ backgroundColor: s.color }}
                />
                <span className="truncate">{s.name}:</span>
              </span>
              <span className="shrink-0 font-mono font-bold tabular-nums text-slate-800">
                {s.value}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

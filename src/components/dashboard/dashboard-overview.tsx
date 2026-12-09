"use client";

import { useMemo, useState } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import type { Project, EntryLogRow, ComputedSummary } from "@/lib/types";
import { cn } from "@/lib/utils";

interface DashboardOverviewProps {
  projects: Project[];
  entries: EntryLogRow[];
  summary: ComputedSummary | null;
  loading?: boolean;
}

interface DonutSegment {
  name: string;
  value: number;
  color: string;
}

interface BarBreakdownItem {
  name: string;
  count: number;
}

// Multi-hue palette matching the crisp pill-bar aesthetics
const BAR_PALETTE = [
  "#4A7FB5", // steel blue
  "#F28E2B", // warm orange
  "#E15759", // coral red
  "#49B6A8", // teal
  "#4E9F50", // emerald green
  "#EDC948", // golden yellow
  "#B07AA1", // muted purple
  "#949AA3", // neutral gray (Others / 8th)
];

export function DashboardOverview({
  projects,
  entries,
  summary,
  loading = false,
}: DashboardOverviewProps) {
  // Map Project Name -> PMC
  const projectPmcMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of projects) {
      map.set(p.projectName, p.pmc || "Unassigned");
    }
    return map;
  }, [projects]);

  // ===== ROW 1: 5 Donut KPI Cards (Summary + Daily Entry Log) =====
  const donutCards = useMemo(() => {
    const t = summary?.total;

    // Card 1: PMC (Level 1) from Summary
    const l1Appr = t?.l1a ?? 0;
    const l1Prog = t?.l1p ?? 0;
    const l1Rej = t?.l1r ?? 0;
    const l1Total = l1Appr + l1Prog + l1Rej;

    // Card 2: PGMC (Level 2) from Summary
    const l2Appr = t?.l2a ?? 0;
    const l2Prog = t?.l2p ?? 0;
    const l2Rej = t?.l2r ?? 0;
    const l2Total = l2Appr + l2Prog + l2Rej;

    // Card 3: APCRDA (Level 3) from Summary
    const l3Appr = t?.l3a ?? 0;
    const l3Prog = t?.l3p ?? 0;
    const l3Rej = t?.l3r ?? 0;
    const l3Total = l3Appr + l3Prog + l3Rej;

    // Card 4 & 5: Daily Log Actions & Compliance Issues
    let logApproved = 0;
    let logSubmitted = 0;
    let logRejected = 0;
    let totalIssues = 0;
    let cleanEntries = 0;
    let flaggedEntries = 0;
    let rejectedWithIssues = 0;

    for (const e of entries) {
      const act = (e["Action (Approved / Rejected)"] || "").toLowerCase();
      const iss = parseInt(e["Issues Raised"] || "0", 10) || 0;
      totalIssues += iss;

      if (act === "approved") logApproved += 1;
      else if (act === "rejected") logRejected += 1;
      else if (act.includes("submitted")) logSubmitted += 1;

      if (iss > 0 && act === "rejected") rejectedWithIssues += 1;
      else if (iss > 0) flaggedEntries += 1;
      else cleanEntries += 1;
    }

    const activeProjects =
      summary?.rows.filter((r) => r.todayActivityStatus === "Active").length ?? 0;

    return [
      {
        title: "PMC (LEVEL 1)",
        total: l1Total,
        segments: [
          { name: "Approved", value: l1Appr, color: "#4E9F50" },
          { name: "In Progress", value: l1Prog, color: "#F28E2B" },
          { name: "Rejected", value: l1Rej, color: "#49B6A8" },
        ],
        footerLabel: "APPROVED",
        footerValue: l1Appr,
      },
      {
        title: "PGMC (LEVEL 2)",
        total: l2Total,
        segments: [
          { name: "Approved", value: l2Appr, color: "#1FB5AC" },
          { name: "In Progress", value: l2Prog, color: "#F28E2B" },
          { name: "Rejected", value: l2Rej, color: "#4E9F50" },
        ],
        footerLabel: "APPROVED",
        footerValue: l2Appr,
      },
      {
        title: "APCRDA (LEVEL 3)",
        total: l3Total,
        segments: [
          { name: "Approved", value: l3Appr, color: "#4E9F50" },
          { name: "In Progress", value: l3Prog, color: "#F28E2B" },
          { name: "Rejected", value: l3Rej, color: "#E15759" },
        ],
        footerLabel: "FINAL APPROVED",
        footerValue: l3Appr,
      },
      {
        title: "DAILY LOG ACTIONS",
        total: entries.length,
        segments: [
          { name: "Approved", value: logApproved, color: "#4E9F50" },
          { name: "Submitted", value: logSubmitted, color: "#49B6A8" },
          { name: "Rejected", value: logRejected, color: "#E15759" },
        ],
        footerLabel: "CUM. PENDING",
        footerValue: Math.max(0, t?.cum_pending ?? 0),
      },
      {
        title: "COMPLIANCE & ISSUES",
        total: entries.length,
        segments: [
          { name: "No Issues", value: cleanEntries, color: "#4E9F50" },
          { name: "Appr w/ Issues", value: flaggedEntries, color: "#B07AA1" },
          { name: "Rej w/ Issues", value: rejectedWithIssues, color: "#F28E2B" },
        ],
        footerLabel: `ISSUES RAISED (${activeProjects} PROJ)`,
        footerValue: totalIssues,
      },
    ];
  }, [summary, entries]);

  // ===== ROW 2: 4 Horizontal Pill-Bar Breakdown Cards =====
  const middleCards = useMemo(() => {
    function buildTopBars(
      keyExtractor: (e: EntryLogRow) => string
    ): BarBreakdownItem[] {
      const counts = new Map<string, number>();
      for (const e of entries) {
        const key = keyExtractor(e) || "Unspecified";
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
      const sorted = Array.from(counts.entries())
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

      if (sorted.length <= 8) return sorted;
      const top7 = sorted.slice(0, 7);
      const others = sorted.slice(7).reduce((acc, item) => acc + item.count, 0);
      return [...top7, { name: "Others", count: others }];
    }

    return [
      {
        key: "category",
        title: "Category",
        total: entries.length,
        items: buildTopBars((e) => e.Category),
      },
      {
        key: "formTitle",
        title: "Form Title",
        total: entries.length,
        items: buildTopBars((e) => e["Sub-Category / Form Title"]),
      },
      {
        key: "project",
        title: "Project",
        total: entries.length,
        items: buildTopBars((e) => e["Project Name"]),
      },
      {
        key: "pmc",
        title: "PMC",
        total: entries.length,
        items: buildTopBars(
          (e) => projectPmcMap.get(e["Project Name"]) || "Unassigned"
        ),
      },
    ];
  }, [entries, projectPmcMap]);

  if (loading) {
    return (
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-[245px] animate-pulse rounded-xl border border-slate-200 bg-white"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-[280px] animate-pulse rounded-xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3.5">
      {/* Row 1: 5 Donut KPI Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {donutCards.map((card) => (
          <DonutKpiCard
            key={card.title}
            title={card.title}
            total={card.total}
            segments={card.segments}
            footerLabel={card.footerLabel}
            footerValue={card.footerValue}
          />
        ))}
      </div>

      {/* Row 2: 4 Horizontal Pill-Bar Breakdown Cards */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
        {middleCards.map((card) => (
          <HorizontalBarCard
            key={card.key}
            title={card.title}
            total={card.total}
            items={card.items}
          />
        ))}
      </div>
    </div>
  );
}

function DonutKpiCard({
  title,
  total,
  segments,
  footerLabel,
  footerValue,
}: {
  title: string;
  total: number;
  segments: DonutSegment[];
  footerLabel: string;
  footerValue: number;
}) {
  const hasData = segments.some((s) => s.value > 0);
  const chartData = hasData
    ? segments.filter((s) => s.value > 0)
    : [{ name: "Empty", value: 1, color: "#E2E8F0" }];

  return (
    <div className="flex flex-col justify-between rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-sm">
      <h3 className="text-[11px] font-bold uppercase tracking-wide text-[#8B1E3F]">
        {title}
      </h3>

      <div className="relative mx-auto my-1 h-[126px] w-[140px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={37}
              outerRadius={56}
              startAngle={90}
              endAngle={-270}
              paddingAngle={hasData && chartData.length > 1 ? 2 : 0}
              cornerRadius={hasData && chartData.length > 1 ? 4 : 0}
              stroke="none"
            >
              {chartData.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Pie>
            {hasData && (
              <Tooltip
                formatter={(value: number, name: string) => [
                  value.toLocaleString(),
                  name,
                ]}
                contentStyle={{
                  fontSize: "11px",
                  borderRadius: "8px",
                  border: "1px solid #E2E8F0",
                  padding: "4px 8px",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
                }}
              />
            )}
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="text-lg font-extrabold tabular-nums text-slate-800">
            {total.toLocaleString()}
          </span>
        </div>
      </div>

      <div className="mb-2.5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-[10px] text-slate-600">
        {segments.map((s) => (
          <span key={s.name} className="inline-flex items-center gap-1">
            <span
              className="h-2 w-2 shrink-0 rounded-[2px]"
              style={{ backgroundColor: s.color }}
            />
            <span className="whitespace-nowrap">
              {s.name}{" "}
              <strong className="font-bold tabular-nums text-slate-800">
                {s.value}
              </strong>
            </span>
          </span>
        ))}
      </div>

      <div className="rounded-lg border border-slate-200/80 bg-[#F8FAFC] px-2 py-2 text-center">
        <p className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500">
          {footerLabel}
        </p>
        <p className="mt-0.5 text-lg font-extrabold leading-tight tabular-nums text-[#8B1E3F]">
          {footerValue.toLocaleString()}
        </p>
      </div>
    </div>
  );
}

function HorizontalBarCard({
  title,
  total,
  items,
}: {
  title: string;
  total: number;
  items: BarBreakdownItem[];
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const maxCount = Math.max(1, ...items.map((i) => i.count));

  return (
    <div className="flex flex-col rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-sm transition hover:border-[#8B1E3F]/30">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-[13px] font-bold text-[#8B1E3F]">{title}</h3>
        <span className="rounded-full bg-[#FDF0F2] px-2.5 py-0.5 text-[11px] font-bold tabular-nums text-[#8B1E3F]">
          {total.toLocaleString()}
        </span>
      </div>

      {items.length === 0 ? (
        <div className="grid flex-1 place-items-center py-10 text-xs text-slate-400">
          No data in range
        </div>
      ) : (
        <div className="flex flex-1 flex-col justify-between gap-2.5">
          {items.map((item, idx) => {
            const pct = Math.round((item.count / maxCount) * 100);
            const color =
              item.name === "Others"
                ? BAR_PALETTE[7]
                : BAR_PALETTE[idx % BAR_PALETTE.length];

            return (
              <div
                key={item.name}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="relative flex items-center gap-2.5"
              >
                <span className="w-[106px] shrink-0 truncate text-[11.5px] font-medium text-slate-700">
                  {item.name}
                </span>

                <div className="flex flex-1 items-center">
                  <div
                    className={cn(
                      "h-[7px] min-w-[6px] rounded-full transition-all duration-300"
                    )}
                    style={{
                      width: `${Math.max(3, pct)}%`,
                      backgroundColor: color,
                    }}
                  />
                </div>

                <span className="w-8 shrink-0 text-right text-[11.5px] font-bold tabular-nums text-slate-800">
                  {item.count.toLocaleString()}
                </span>

                {hoveredIdx === idx && (
                  <div className="pointer-events-none absolute left-1/2 top-0 z-20 -translate-x-1/2 -translate-y-[115%] whitespace-nowrap rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-800 shadow-lg">
                    {item.name}:{" "}
                    <span className="font-bold text-[#8B1E3F]">
                      {item.count.toLocaleString()}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

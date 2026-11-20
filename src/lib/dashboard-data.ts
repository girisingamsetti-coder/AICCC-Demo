import type {
  Project,
  EntryLogRow,
  ComputedSummary,
} from "@/lib/types";
import { computeSummary } from "@/lib/compute-summary";

/**
 * Helper: parse a YYYY-MM-DD string to a Date (local midnight).
 * Returns null for empty / invalid values.
 */
function parseDate(s: string): Date | null {
  if (!s) return null;
  const d = new Date(s + "T00:00:00");
  if (isNaN(d.getTime())) return null;
  return d;
}

/** Returns "YYYY-MM-DD" for a Date, or "" if null. */
function toISO(d: Date | null): string {
  return d ? d.toISOString().slice(0, 10) : "";
}

export interface DailyActivityPoint {
  date: string;
  label: string;
  created: number;
  approved: number;
  rejected: number;
  submitted: number;
}

export interface LevelBreakdown {
  level: string;
  shortLabel: string;
  approved: number;
  rejected: number;
  inProgress: number;
  total: number;
}

export interface CategoryBreakdown {
  category: string;
  total: number;
  approved: number;
  pending: number;
  rejected: number;
}

export interface ProjectActivityRow {
  projectName: string;
  hod: string;
  contractor: string;
  pmc: string;
  created: number;
  approved: number;
  rejected: number;
  pending: number;
  lastActivity: string;
}

export interface RecentEntry {
  projectName: string;
  category: string;
  formId: string;
  actionLevel: string;
  action: string;
  createdDate: string;
  actionDate: string;
  status: string; // computed "Current Level Status"
}

export interface DashboardData {
  summary: ComputedSummary;
  dailyActivity: DailyActivityPoint[];
  levelBreakdown: LevelBreakdown[];
  categoryBreakdown: CategoryBreakdown[];
  topProjects: ProjectActivityRow[];
  recentEntries: RecentEntry[];
  totalCreated: number;
  totalApproved: number;
  totalRejected: number;
  totalPending: number;
  activeProjects: number;
  todayCreated: number;
  todayApproved: number;
  todayRejected: number;
  dateRange: { min: string; max: string; default: string };
}

/**
 * Map an Action + Action Level to the "Current Level Status"
 * (mirrors the logic in entrylog-view.tsx so dashboards agree with the log).
 */
export function getCurrentLevelStatus(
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

/**
 * Build all the chart + KPI data needed by the Dashboard view,
 * scoped to an optional project / category filter and bounded by
 * either the full date range or the provided selectedDate (cumulative
 * "as-at" view).
 */
export function buildDashboardData(
  projects: Project[],
  entries: EntryLogRow[],
  selectedDate: string,
  minDate: string,
  maxDate: string,
  filters?: { project?: string; category?: string }
): DashboardData {
  // Filter entries by project/category if provided
  const fProj = filters?.project && filters.project !== "all" ? filters.project : null;
  const fCat = filters?.category && filters.category !== "all" ? filters.category : null;

  const visibleEntries = entries.filter((e) => {
    if (fProj && e["Project Name"] !== fProj) return false;
    if (fCat && e["Category"] !== fCat) return false;
    return true;
  });

  // Summary (cumulative as-at selected date)
  const summary = computeSummary(projects, entries, selectedDate);

  // Build a continuous list of dates from minDate → maxDate
  const minD = parseDate(minDate) || parseDate(selectedDate) || new Date();
  const maxD = parseDate(maxDate) || parseDate(selectedDate) || new Date();
  if (minD.getTime() > maxD.getTime()) {
    // Defensive: if range is invalid, fall back to selectedDate only
    minD.setTime(maxD.getTime());
  }

  const allDates: string[] = [];
  {
    const cur = new Date(minD.getTime());
    while (cur.getTime() <= maxD.getTime()) {
      allDates.push(toISO(cur));
      cur.setDate(cur.getDate() + 1);
    }
  }

  // Per-day aggregates (full visible entries; not gated by selectedDate so
  // the trend line shows the entire available history)
  const byDateMap = new Map<
    string,
    { created: number; approved: number; rejected: number; submitted: number }
  >();
  for (const iso of allDates) {
    byDateMap.set(iso, { created: 0, approved: 0, rejected: 0, submitted: 0 });
  }
  for (const e of visibleEntries) {
    const createdD = e["Created Date"] || "";
    const actionD = e["Action Date"] || "";
    const act = (e["Action (Approved / Rejected)"] || "").toLowerCase();
    if (createdD && byDateMap.has(createdD)) {
      const row = byDateMap.get(createdD)!;
      row.created += 1;
    }
    if (actionD && byDateMap.has(actionD)) {
      const row = byDateMap.get(actionD)!;
      if (act.includes("approved")) row.approved += 1;
      else if (act.includes("rejected")) row.rejected += 1;
      else if (act.includes("submitted")) row.submitted += 1;
    }
  }
  const dailyActivity: DailyActivityPoint[] = allDates.map((iso) => {
    const d = parseDate(iso)!;
    const v = byDateMap.get(iso)!;
    return {
      date: iso,
      label: `${(d.getMonth() + 1).toString().padStart(2, "0")}-${d
        .getDate()
        .toString()
        .padStart(2, "0")}`,
      created: v.created,
      approved: v.approved,
      rejected: v.rejected,
      submitted: v.submitted,
    };
  });

  // Level breakdown (across full history of visible entries)
  const levels = ["Level 1", "Level 2", "Level 3"];
  const levelMap: Record<string, { approved: number; rejected: number; inProgress: number }> = {
    "Level 1": { approved: 0, rejected: 0, inProgress: 0 },
    "Level 2": { approved: 0, rejected: 0, inProgress: 0 },
    "Level 3": { approved: 0, rejected: 0, inProgress: 0 },
  };
  for (const e of visibleEntries) {
    const lvl = e["Action Level"] || "";
    if (!levelMap[lvl]) continue;
    const act = (e["Action (Approved / Rejected)"] || "").toLowerCase();
    if (act.includes("approved")) levelMap[lvl].approved += 1;
    else if (act.includes("rejected")) levelMap[lvl].rejected += 1;
    else if (act.includes("submitted")) levelMap[lvl].inProgress += 1;
  }
  const levelBreakdown: LevelBreakdown[] = levels.map((lvl) => {
    const v = levelMap[lvl];
    return {
      level: lvl,
      shortLabel: lvl === "Level 1" ? "PMC" : lvl === "Level 2" ? "PGMC" : "APCRDA",
      approved: v.approved,
      rejected: v.rejected,
      inProgress: v.inProgress,
      total: v.approved + v.rejected + v.inProgress,
    };
  });

  // Category breakdown
  const catMap = new Map<
    string,
    { total: number; approved: number; pending: number; rejected: number }
  >();
  for (const e of visibleEntries) {
    const c = e["Category"] || "Uncategorized";
    if (!catMap.has(c)) catMap.set(c, { total: 0, approved: 0, pending: 0, rejected: 0 });
    const row = catMap.get(c)!;
    row.total += 1;
    const act = (e["Action (Approved / Rejected)"] || "").toLowerCase();
    if (act.includes("approved")) row.approved += 1;
    else if (act.includes("rejected")) row.rejected += 1;
    else row.pending += 1;
  }
  const categoryBreakdown: CategoryBreakdown[] = Array.from(catMap.entries())
    .map(([category, v]) => ({ category, ...v }))
    .sort((a, b) => b.total - a.total);

  // Top projects by activity (within visible entries)
  const projMap = new Map<
    string,
    {
      projectName: string;
      hod: string;
      contractor: string;
      pmc: string;
      created: number;
      approved: number;
      rejected: number;
      pending: number;
      lastActivity: string;
    }
  >();
  // Seed from projects master list so we have hod/contractor/pmc lookup
  const projMeta = new Map<string, Project>();
  for (const p of projects) projMeta.set(p.projectName, p);

  for (const e of visibleEntries) {
    const pn = e["Project Name"] || "";
    if (!pn) continue;
    if (!projMap.has(pn)) {
      const meta = projMeta.get(pn);
      projMap.set(pn, {
        projectName: pn,
        hod: meta?.hod || "-",
        contractor: meta?.contractor || "-",
        pmc: meta?.pmc || "-",
        created: 0,
        approved: 0,
        rejected: 0,
        pending: 0,
        lastActivity: "",
      });
    }
    const row = projMap.get(pn)!;
    row.created += 1;
    const act = (e["Action (Approved / Rejected)"] || "").toLowerCase();
    const actionD = e["Action Date"] || "";
    if (act.includes("approved")) row.approved += 1;
    else if (act.includes("rejected")) row.rejected += 1;
    else row.pending += 1;
    if (actionD && actionD > row.lastActivity) row.lastActivity = actionD;
  }
  const topProjects: ProjectActivityRow[] = Array.from(projMap.values())
    .sort(
      (a, b) =>
        b.created +
        b.approved +
        b.rejected +
        b.pending -
        (a.created + a.approved + a.rejected + a.pending)
    )
    .slice(0, 8);

  // Recent entries (most recent first by Action Date then Created Date)
  const recentEntries: RecentEntry[] = visibleEntries
    .slice()
    .sort((a, b) => {
      const ad = (a["Action Date"] || a["Created Date"] || "");
      const bd = (b["Action Date"] || b["Created Date"] || "");
      return bd.localeCompare(ad);
    })
    .slice(0, 8)
    .map((e) => ({
      projectName: e["Project Name"] || "-",
      category: e["Category"] || "-",
      formId: e["Form ID"] || "-",
      actionLevel: e["Action Level"] || "-",
      action: e["Action (Approved / Rejected)"] || "-",
      createdDate: e["Created Date"] || "-",
      actionDate: e["Action Date"] || "-",
      status: getCurrentLevelStatus(
        e["Action Level"] || "",
        e["Action (Approved / Rejected)"] || ""
      ),
    }));

  // Headline totals (across full history of visible entries)
  let totalCreated = 0;
  let totalApproved = 0;
  let totalRejected = 0;
  let totalPending = 0;
  for (const e of visibleEntries) {
    totalCreated += 1;
    const act = (e["Action (Approved / Rejected)"] || "").toLowerCase();
    if (act.includes("approved")) totalApproved += 1;
    else if (act.includes("rejected")) totalRejected += 1;
    else totalPending += 1;
  }

  // Today/selected-date activity (full project set, not filtered by project/category
  // — keep KPIs aligned with the selected date)
  const sel = parseDate(selectedDate);
  let todayCreated = 0;
  let todayApproved = 0;
  let todayRejected = 0;
  let activeProjects = 0;
  if (sel) {
    for (const e of entries) {
      const createdD = parseDate(e["Created Date"] || "");
      const actionD = parseDate(e["Action Date"] || "");
      const act = (e["Action (Approved / Rejected)"] || "").toLowerCase();
      if (createdD && createdD.getTime() === sel.getTime()) todayCreated += 1;
      if (actionD && actionD.getTime() === sel.getTime()) {
        if (act.includes("approved")) todayApproved += 1;
        else if (act.includes("rejected")) todayRejected += 1;
      }
    }
    activeProjects = summary.rows.filter((r) => r.todayActivityStatus === "Active").length;
  }

  return {
    summary,
    dailyActivity,
    levelBreakdown,
    categoryBreakdown,
    topProjects,
    recentEntries,
    totalCreated,
    totalApproved,
    totalRejected,
    totalPending,
    activeProjects,
    todayCreated,
    todayApproved,
    todayRejected,
    dateRange: { min: minDate, max: maxDate, default: selectedDate },
  };
}

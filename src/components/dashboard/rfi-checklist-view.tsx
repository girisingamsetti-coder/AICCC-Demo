"use client";

import { useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileText,
  ListChecks,
  Search,
  X,
} from "lucide-react";
import {
  CHECKLISTS,
  INITIAL_RFI_FILTERS,
  RFI_COLORS,
  RFI_CONTRACTORS,
  RFI_PMCS,
  RFI_PROJECTS,
  RFI_QUESTIONS,
  RFI_RECORDS,
  RFI_SLA_DAYS,
  RFI_STATUSES,
  RFI_TODAY,
  RISK_COLORS,
  SHORT_NAMES,
  TOP_CHART_COLORS,
  TOP_CARD_MULTILINE,
  TOP_CARD_NAMES,
  aggregateByEntity,
  aggregateByQuestion,
  aggregateRows,
  classifyRisk,
  complianceColor,
  downloadCsv,
  findRepeatIssues,
  fmtPct,
  niceTicks,
  previousPeriodFilters,
  queryRfis,
  resolveDateRange,
  uniqueCount,
  type CountsSummary,
  type RfiFilterState,
  type RfiProject,
  type RfiQueryResult,
  type RfiQuestion,
  type RfiRecord,
  type RfiResponseRow,
} from "@/lib/rfi-data";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  LabelList,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cn } from "@/lib/utils";
import {
  sortRows,
  toggleSortState,
  type SortDir,
  type SortState,
} from "@/lib/table-sort";

type ContractorFieldKind =
  | "rfis"
  | "projects"
  | "checklists"
  | "yes"
  | "no"
  | "na"
  | "rfisWithNo"
  | "pending"
  | "bypasses"
  | "flaggedRfis";

type ModalState =
  | { type: "rfi"; rfiId: number }
  | { type: "contractor"; contractorId: string }
  | {
      type: "contractorField";
      contractorId: string;
      field: ContractorFieldKind;
    }
  | { type: "questionNo"; questionId: string }
  | null;

type RegisterSortKey =
  | "no"
  | "date"
  | "p"
  | "w"
  | "c"
  | "m"
  | "cl"
  | "qs"
  | "y"
  | "n"
  | "a"
  | "comp"
  | "risk"
  | "st"
  | "insp";

type ContractorRankSortKey =
  | "rank"
  | "contractor"
  | "rfi"
  | "projects"
  | "checklists"
  | "yes"
  | "no"
  | "na"
  | "comp"
  | "wno"
  | "pend";

type FailedReqSortKey =
  | "rank"
  | "checklist"
  | "req"
  | "responses"
  | "no"
  | "noPct"
  | "rfi"
  | "projects"
  | "contractors";

type BypassContractorSortKey =
  | "sno"
  | "contractor"
  | "bypasses"
  | "flaggedRfis"
  | "totalRfis"
  | "rate";
type BypassRfiSortKey =
  | "sno"
  | "rfi"
  | "date"
  | "contractor"
  | "checklist"
  | "qs"
  | "pmc"
  | "status";
type ProjectWiseSortKey = "project" | `c${number}`;
type PmcPerfSortKey =
  | "pmc"
  | "rfi"
  | "projects"
  | "contractors"
  | "yes"
  | "no"
  | "na"
  | "comp"
  | "topFail";
type PmcInspSortKey =
  | "pmc"
  | "as"
  | "cp"
  | "pe"
  | "ap"
  | "rj"
  | "avg"
  | "mx"
  | "sla";

interface RegisterPreset {
  label: string;
  fn: (r: RfiRecord) => boolean;
}

const DATE_RANGE_OPTIONS: [string, string][] = [
  ["all", "Overall (all dates)"],
  ["7", "Last 7 days"],
  ["30", "Last 30 days"],
  ["90", "Last 90 days"],
  ["180", "Last 180 days"],
  ["thisM", "This month"],
  ["lastM", "Last month"],
  ["ytd", "This year"],
];

export function RfiChecklistView() {
  // Pending filter dropdown state & applied filter state
  const [draft, setDraft] = useState<RfiFilterState>(INITIAL_RFI_FILTERS);
  const [filters, setFilters] = useState<RfiFilterState>(INITIAL_RFI_FILTERS);
  const [globalSearch, setGlobalSearch] = useState("");
  const [sortDir, setSortDir] = useState<1 | -1>(1);
  const [contractorSort, setContractorSort] = useState<
    SortState<ContractorRankSortKey>
  >({ key: null, dir: "asc" });
  const [failedReqSort, setFailedReqSort] = useState<
    SortState<FailedReqSortKey>
  >({ key: null, dir: "desc" });
  const [bypassTab, setBypassTab] = useState<"contractor" | "rfis">(
    "contractor"
  );
  const [bypassContractorSort, setBypassContractorSort] = useState<
    SortState<BypassContractorSortKey>
  >({ key: null, dir: "desc" });
  const [bypassRfiSort, setBypassRfiSort] = useState<
    SortState<BypassRfiSortKey>
  >({ key: null, dir: "desc" });
  const [projectWiseSort, setProjectWiseSort] = useState<
    SortState<ProjectWiseSortKey>
  >({ key: null, dir: "asc" });
  const [pmcPerfSort, setPmcPerfSort] = useState<SortState<PmcPerfSortKey>>({
    key: null,
    dir: "asc",
  });
  const [pmcInspSort, setPmcInspSort] = useState<SortState<PmcInspSortKey>>({
    key: null,
    dir: "asc",
  });
  const [modal, setModal] = useState<ModalState>(null);

  // RFI Register state
  const [regSearch, setRegSearch] = useState("");
  const [regProject, setRegProject] = useState("");
  const [regContractor, setRegContractor] = useState("");
  const [regPmc, setRegPmc] = useState("");
  const [regStatus, setRegStatus] = useState("");
  const [regRespFilter, setRegRespFilter] = useState<"" | "no" | "zero" | "pend">("");
  const [regSort, setRegSort] = useState<SortState<RegisterSortKey>>({
    key: null,
    dir: "asc",
  });
  const [regPage, setRegPage] = useState(0);
  const [regPreset, setRegPreset] = useState<RegisterPreset | null>(null);

  const registerRef = useRef<HTMLDivElement>(null);

  // Compute current + previous period datasets
  const Q0 = useMemo(() => queryRfis(filters), [filters]);
  const PQ = useMemo(
    () => queryRfis(previousPeriodFilters(filters)),
    [filters]
  );

  const overallAgg = useMemo(() => aggregateRows(Q0.rows), [Q0.rows]);
  const prevAgg = useMemo(() => aggregateRows(PQ.rows), [PQ.rows]);

  // Checklist summary per index (0..6)
  const checklistStats = useMemo(
    () =>
      CHECKLISTS.map((_, i) => ({
        i,
        ...aggregateRows(Q0.rows.filter((r) => r.ci === i)),
        pendCount: Q0.rf.filter(
          (r) => r.cl.includes(i) && r.i.s === "Pending"
        ).length,
      })),
    [Q0]
  );

  const totalPendingChecklists = useMemo(
    () => checklistStats.reduce((sum, x) => sum + x.pendCount, 0),
    [checklistStats]
  );

  // Monthly trend (last 10+ months up to RFI_TODAY)
  const monthlyTrend = useMemo(() => {
    const mk = (d: Date) => d.toISOString().slice(0, 7);
    const end = new Date(
      Date.UTC(RFI_TODAY.getUTCFullYear(), RFI_TODAY.getUTCMonth(), 1)
    );
    let st = new Date(
      Date.UTC(end.getUTCFullYear(), end.getUTCMonth() - 9, 1)
    );
    const allMonths = [...new Set(Q0.rows.map((r) => r.r.date.slice(0, 7)))].sort();
    if (allMonths[0] && allMonths[0] < mk(st)) {
      st = new Date(allMonths[0] + "-01T00:00:00Z");
    }
    const keys: string[] = [];
    for (
      let d = new Date(st);
      d <= end;
      d = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1))
    ) {
      keys.push(mk(d));
    }
    const values = keys.map((k) =>
      aggregateRows(Q0.rows.filter((r) => r.r.date.slice(0, 7) === k))
    );
    const labels = keys.map(
      (k) =>
        new Date(k + "-01T00:00:00Z").toLocaleString("en", {
          month: "short",
          timeZone: "UTC",
        }) +
        " " +
        k.slice(2, 4)
    );
    return { keys, labels, values };
  }, [Q0.rows]);

  // Contractor, PMC, and Question aggregations
  const contractorAgg = useMemo(
    () => aggregateByEntity(Q0, (r) => r.r.c),
    [Q0]
  );
  const pmcAgg = useMemo(() => aggregateByEntity(Q0, (r) => r.r.m), [Q0]);
  const questionAgg = useMemo(() => aggregateByQuestion(Q0.rows), [Q0.rows]);
  const topFailedQuestions = useMemo(
    () => questionAgg.filter((x) => x.n > 0).sort((a, b) => b.n - a.n),
    [questionAgg]
  );
  // All-N/A Checklist Bypass Analysis (selected checklist with every question marked N/A)
  const naBypassAnalysis = useMemo(() => {
    const events: { r: RfiRecord; ci: number; qCount: number }[] = [];
    const byChecklist = new Map<number, number>();
    const byContractor = new Map<
      string,
      {
        c: RfiRecord["c"];
        bypasses: number;
        rfiIds: Set<number>;
      }
    >();

    for (const r of Q0.rf) {
      for (const ci of r.cl) {
        if (filters.cl !== "" && ci !== +filters.cl) continue;
        const qRows = r.rows.filter((x) => x.ci === ci);
        if (qRows.length > 0 && qRows.every((x) => x.a === "N/A")) {
          events.push({ r, ci, qCount: qRows.length });
          byChecklist.set(ci, (byChecklist.get(ci) ?? 0) + 1);
          let entry = byContractor.get(r.c.id);
          if (!entry) {
            entry = {
              c: r.c,
              bypasses: 0,
              rfiIds: new Set<number>(),
            };
            byContractor.set(r.c.id, entry);
          }
          entry.bypasses += 1;
          entry.rfiIds.add(r.id);
        }
      }
    }

    const totalRfisByContractor = new Map<string, number>();
    for (const r of Q0.rf) {
      totalRfisByContractor.set(
        r.c.id,
        (totalRfisByContractor.get(r.c.id) ?? 0) + 1
      );
    }

    const contractorRows = Array.from(byContractor.values())
      .map((entry) => {
        const totalRfis = totalRfisByContractor.get(entry.c.id) ?? 0;
        const flaggedRfis = entry.rfiIds.size;
        return {
          c: entry.c,
          bypasses: entry.bypasses,
          flaggedRfis,
          totalRfis,
          rate: totalRfis ? (flaggedRfis / totalRfis) * 100 : 0,
        };
      })
      .sort((a, b) => b.bypasses - a.bypasses || b.rate - a.rate)
      .map((row, idx) => ({ ...row, sno: idx + 1 }));

    const checklistBreakdown = Array.from(byChecklist.entries())
      .map(([ci, count]) => ({ ci, name: SHORT_NAMES[ci], count }))
      .sort((a, b) => b.count - a.count);

    const sortedEvents = [...events]
      .sort((a, b) => b.r.date.localeCompare(a.r.date))
      .map((ev, idx) => ({ ...ev, sno: idx + 1 }));
    const flaggedRfiCount = uniqueCount(events, (e) => e.r.id);
    const bypassPct = Q0.rf.length
      ? (flaggedRfiCount / Q0.rf.length) * 100
      : 0;

    return {
      events: sortedEvents,
      contractorRows,
      checklistBreakdown,
      bypassPct,
    };
  }, [Q0.rf, filters.cl]);

  // PMC inspection metrics & monthly trend
  const pmcInspectionStats = useMemo(
    () =>
      RFI_PMCS.map((m) => {
        const R = Q0.rf.filter((r) => r.m.id === m.id);
        const Cp = R.filter((r) => r.i.s === "Completed");
        const tats = Cp.map((r) => r.i.tat).filter(
          (v): v is number => v !== null
        );
        return {
          m,
          as: R.length,
          cp: Cp.length,
          pe: R.length - Cp.length,
          ap: R.filter((r) => r.st === "Approved").length,
          rj: R.filter((r) => r.st.startsWith("R")).length,
          avg: tats.length
            ? tats.reduce((a, b) => a + b, 0) / tats.length
            : null,
          mx: tats.length ? Math.max(...tats) : null,
          sla: R.filter(
            (r) =>
              r.i.s === "Pending" &&
              (RFI_TODAY.getTime() - new Date(r.date).getTime()) / 864e5 >
                RFI_SLA_DAYS
          ).length,
        };
      }),
    [Q0.rf]
  );

  // Sorted Contractor Ranking
  const rankedContractors = useMemo(
    () =>
      [...contractorAgg]
        .sort((a, b) =>
          a.c === null
            ? 1
            : b.c === null
              ? -1
              : (b.c - a.c) * sortDir
        )
        .map((item, idx) => ({
          ...item,
          rank: idx + 1,
          projectCount: uniqueCount(item.rs, (r) => r.r.p.id),
        })),
    [contractorAgg, sortDir]
  );

  const sortedContractors = useMemo(
    () =>
      sortRows(rankedContractors, contractorSort, {
        rank: (x) => x.rank,
        contractor: (x) => x.k.n,
        rfi: (x) => x.rfi,
        projects: (x) => x.projectCount,
        checklists: (x) => x.sub,
        yes: (x) => x.y,
        no: (x) => x.n,
        na: (x) => x.a,
        comp: (x) => x.c,
        wno: (x) => x.wno,
        pend: (x) => x.pend,
      }),
    [rankedContractors, contractorSort]
  );

  // Frequent NOs (top 10, sortable across all columns)
  const rankedFailedQuestions = useMemo(
    () =>
      topFailedQuestions.slice(0, 10).map((item, idx) => ({
        ...item,
        rank: idx + 1,
        noPct: item.ap ? (item.n / item.ap) * 100 : null,
      })),
    [topFailedQuestions]
  );

  const sortedFailedQuestions = useMemo(
    () =>
      sortRows(rankedFailedQuestions, failedReqSort, {
        rank: (x) => x.rank,
        checklist: (x) => SHORT_NAMES[x.q.ci],
        req: (x) => x.q.t,
        responses: (x) => x.t,
        no: (x) => x.n,
        noPct: (x) => x.noPct,
        rfi: (x) => x.rfi,
        projects: (x) => x.pj,
        contractors: (x) => x.ct,
      }),
    [rankedFailedQuestions, failedReqSort]
  );

  // All-N/A Bypass sortable rows
  const sortedBypassContractors = useMemo(
    () =>
      sortRows(naBypassAnalysis.contractorRows, bypassContractorSort, {
        sno: (x) => x.sno,
        contractor: (x) => x.c.n,
        bypasses: (x) => x.bypasses,
        flaggedRfis: (x) => x.flaggedRfis,
        totalRfis: (x) => x.totalRfis,
        rate: (x) => x.rate,
      }),
    [naBypassAnalysis.contractorRows, bypassContractorSort]
  );

  const sortedBypassEvents = useMemo(
    () =>
      sortRows(naBypassAnalysis.events, bypassRfiSort, {
        sno: (x) => x.sno,
        rfi: (x) => x.r.no,
        date: (x) => x.r.date,
        contractor: (x) => x.r.c.n,
        checklist: (x) => SHORT_NAMES[x.ci],
        qs: (x) => x.qCount,
        pmc: (x) => x.r.m.n,
        status: (x) => x.r.st,
      }),
    [naBypassAnalysis.events, bypassRfiSort]
  );

  // Project-wise heatmap rows (sortable by project or any checklist column)
  const projectWiseRows = useMemo(
    () =>
      RFI_PROJECTS.map((p) => ({
        p,
        cells: SHORT_NAMES.map((_, ci) =>
          aggregateRows(Q0.rows.filter((r) => r.r.p.id === p.id && r.ci === ci))
        ),
      })),
    [Q0.rows]
  );

  const sortedProjectWiseRows = useMemo(() => {
    if (!projectWiseSort.key) return projectWiseRows;
    if (projectWiseSort.key === "project") {
      return sortRows(projectWiseRows, projectWiseSort, {
        project: (r) => r.p.n.replace("Sample – ", ""),
      } as Record<ProjectWiseSortKey, (r: (typeof projectWiseRows)[number]) => string | number | null>);
    }
    const ci = parseInt(projectWiseSort.key.slice(1), 10);
    return sortRows(projectWiseRows, projectWiseSort, {
      [projectWiseSort.key]: (r) => r.cells[ci]?.c ?? null,
    } as Record<ProjectWiseSortKey, (r: (typeof projectWiseRows)[number]) => string | number | null>);
  }, [projectWiseRows, projectWiseSort]);

  // PMC performance rows (sortable)
  const pmcPerfRows = useMemo(
    () =>
      pmcAgg.map((x) => {
        const topFail = aggregateByQuestion(x.rs).sort((a, b) => b.n - a.n)[0];
        return {
          ...x,
          projectCount: uniqueCount(x.rs, (r) => r.r.p.id),
          contractorCount: uniqueCount(x.rs, (r) => r.r.c.id),
          topFailTitle: topFail && topFail.n ? topFail.q.t : "",
        };
      }),
    [pmcAgg]
  );

  const sortedPmcPerf = useMemo(
    () =>
      sortRows(pmcPerfRows, pmcPerfSort, {
        pmc: (x) => x.k.n,
        rfi: (x) => x.rfi,
        projects: (x) => x.projectCount,
        contractors: (x) => x.contractorCount,
        yes: (x) => x.y,
        no: (x) => x.n,
        na: (x) => x.a,
        comp: (x) => x.c,
        topFail: (x) => x.topFailTitle,
      }),
    [pmcPerfRows, pmcPerfSort]
  );

  // PMC inspection performance rows (sortable)
  const sortedPmcInsp = useMemo(
    () =>
      sortRows(pmcInspectionStats, pmcInspSort, {
        pmc: (x) => x.m.n,
        as: (x) => x.as,
        cp: (x) => x.cp,
        pe: (x) => x.pe,
        ap: (x) => x.ap,
        rj: (x) => x.rj,
        avg: (x) => x.avg,
        mx: (x) => x.mx,
        sla: (x) => x.sla,
      }),
    [pmcInspectionStats, pmcInspSort]
  );

  // RFI Register rows
  const registerFiltered = useMemo(() => {
    const s = regSearch.trim().toLowerCase();
    const zero = { y: 0, n: 0, a: 0 };
    const getB = (r: RfiRecord) => Q0.by.get(r) || zero;

    const list = Q0.rf
      .filter(
        (r) =>
          (!regPreset || regPreset.fn(r)) &&
          (!regProject || r.p.id === regProject) &&
          (!regContractor || r.c.id === regContractor) &&
          (!regPmc || r.m.id === regPmc) &&
          (!regStatus || r.st === regStatus) &&
          (!s ||
            `${r.no} ${r.c.n} ${r.p.n} ${r.m.n} ${r.w}`
              .toLowerCase()
              .includes(s)) &&
          (!regRespFilter ||
            (regRespFilter === "no"
              ? getB(r).n > 0
              : regRespFilter === "zero"
                ? getB(r).n === 0
                : r.i.s === "Pending"))
      )
      .sort((a, b) => b.date.localeCompare(a.date));

    const riskOrder: Record<string, number> = {
      Compliant: 0,
      "Needs Attention": 1,
      "High Attention": 2,
      "Critical Review": 3,
    };

    return sortRows(list, regSort, {
      no: (r) => r.no,
      date: (r) => r.date,
      p: (r) => r.p.n,
      w: (r) => r.w,
      c: (r) => r.c.n,
      m: (r) => r.m.n,
      cl: (r) => r.cl.map((i) => SHORT_NAMES[i]).join(", "),
      qs: (r) => r.rows.length,
      y: (r) => getB(r).y,
      n: (r) => getB(r).n,
      a: (r) => getB(r).a,
      comp: (r) => {
        const b = getB(r);
        return b.y + b.n ? (b.y / (b.y + b.n)) * 100 : null;
      },
      risk: (r) => riskOrder[classifyRisk(getB(r).n)] ?? 99,
      st: (r) => r.st,
      insp: (r) => r.i.s,
    });
  }, [
    Q0,
    regPreset,
    regProject,
    regContractor,
    regPmc,
    regStatus,
    regSearch,
    regRespFilter,
    regSort,
  ]);

  const regTotalPages = Math.max(1, Math.ceil(registerFiltered.length / 15));
  const regSafePage = Math.min(regPage, regTotalPages - 1);
  const regPageRows = registerFiltered.slice(
    regSafePage * 15,
    regSafePage * 15 + 15
  );

  // Filter actions
  function applyFilters() {
    const { from, to } = resolveDateRange(draft.dr);
    setFilters({ ...draft, from, to });
    setRegPage(0);
  }

  function clearAllFilters() {
    const reset = INITIAL_RFI_FILTERS();
    setDraft(reset);
    setFilters(reset);
    setGlobalSearch("");
    setRegSearch("");
    setRegProject("");
    setRegContractor("");
    setRegPmc("");
    setRegStatus("");
    setRegPreset(null);
    setRegRespFilter("");
    setRegPage(0);
  }

  function removeFilterChip(key: keyof RfiFilterState) {
    const val = key === "dr" ? "all" : "";
    const nextDraft = { ...draft, [key]: val };
    const { from, to } = resolveDateRange(nextDraft.dr);
    const nextFilters = { ...nextDraft, from, to };
    setDraft(nextDraft);
    setFilters(nextFilters);
    setRegPage(0);
  }

  function filterByProject(projectId: string) {
    const next = { ...draft, project: projectId };
    const { from, to } = resolveDateRange(next.dr);
    setDraft(next);
    setFilters({ ...next, from, to });
    setRegPage(0);
  }

  function applyRegisterPreset(label: string, fn: (r: RfiRecord) => boolean) {
    setRegPreset({ label, fn });
    setRegPage(0);
    setModal(null);
    setTimeout(() => {
      registerRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 50);
  }

  function handleGlobalSearchSubmit(val: string) {
    const match = RFI_RECORDS.find(
      (x) => x.no.toLowerCase() === val.trim().toLowerCase()
    );
    if (match) {
      setModal({ type: "rfi", rfiId: match.id });
      return;
    }
    registerRef.current?.scrollIntoView({ behavior: "smooth" });
  }

  function toggleRegisterSort(k: RegisterSortKey) {
    setRegSort((s) => toggleSortState(s, k));
  }

  // Active chips list
  const activeChips = useMemo(() => {
    const chips: { key: keyof RfiFilterState; label: string }[] = [];
    const lookup: Record<string, { title: string; opts: [string, string][] }> = {
      dr: { title: "Date", opts: DATE_RANGE_OPTIONS },
      project: {
        title: "Project",
        opts: RFI_PROJECTS.map((p) => [p.id, p.n]),
      },
      contractor: {
        title: "Contractor",
        opts: RFI_CONTRACTORS.map((c) => [c.id, c.n]),
      },
      pmc: { title: "PMC", opts: RFI_PMCS.map((m) => [m.id, m.n]) },
      cl: {
        title: "Checklist",
        opts: CHECKLISTS.map((c, i) => [String(i), c.title]),
      },
      status: {
        title: "RFI status",
        opts: RFI_STATUSES.map((s) => [s, s]),
      },
      insp: {
        title: "PMC inspection",
        opts: [
          ["Completed", "Completed"],
          ["Pending", "Pending"],
        ],
      },
      cls: {
        title: "Classification",
        opts: Object.keys(RISK_COLORS).map((k) => [k, k]),
      },
    };

    for (const k of Object.keys(filters) as (keyof RfiFilterState)[]) {
      if (k === "from" || k === "to") continue;
      const v = filters[k];
      if (!v || (k === "dr" && v === "all")) continue;
      const meta = lookup[k];
      const found = meta?.opts.find((o) => o[0] === v);
      chips.push({
        key: k,
        label: `${meta?.title ?? k}: ${found ? found[1] : v}`,
      });
    }
    return chips;
  }, [filters]);

  return (
    <div className="min-h-full bg-[#FDF6F4] pb-8 text-[#222]">
      {/* Global Filter Bar */}
      <section className="mb-4 rounded-[14px] border border-[#F1E6E3] bg-white p-3.5 shadow-[0_1px_8px_rgba(120,40,40,0.08)]">
        <div className="flex items-end gap-2 overflow-x-auto pb-1">
          <label className="flex min-w-[155px] flex-[2_1_170px] flex-col gap-0.5 text-[10.5px] font-bold text-[#6F6A69]">
            <span>Search</span>
            <input
              type="text"
              value={globalSearch}
              onChange={(e) => {
                setGlobalSearch(e.target.value);
                setRegSearch(e.target.value);
                setRegPage(0);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleGlobalSearchSubmit(globalSearch);
              }}
              placeholder="RFI ID, contractor, project…"
              className="h-8 w-full rounded-lg border border-[#E2D6D3] bg-white px-2 text-xs font-normal text-[#222] outline-none focus:border-[#8D1C36]"
            />
          </label>

          <FilterDropdown
            label="Date"
            className="min-w-[160px] flex-[0_0_160px]"
            value={draft.dr}
            onChange={(v) => setDraft((d) => ({ ...d, dr: v }))}
            options={DATE_RANGE_OPTIONS}
            includeAll={false}
          />
          <FilterDropdown
            label="Project"
            value={draft.project}
            onChange={(v) => setDraft((d) => ({ ...d, project: v }))}
            options={RFI_PROJECTS.map((p) => [p.id, p.n])}
          />
          <FilterDropdown
            label="Contractor"
            value={draft.contractor}
            onChange={(v) => setDraft((d) => ({ ...d, contractor: v }))}
            options={RFI_CONTRACTORS.map((c) => [c.id, c.n])}
          />
          <FilterDropdown
            label="PMC"
            value={draft.pmc}
            onChange={(v) => setDraft((d) => ({ ...d, pmc: v }))}
            options={RFI_PMCS.map((m) => [m.id, m.n])}
          />
          <FilterDropdown
            label="Checklist"
            value={draft.cl}
            onChange={(v) => setDraft((d) => ({ ...d, cl: v }))}
            options={CHECKLISTS.map((c, i) => [String(i), c.title])}
          />
          <FilterDropdown
            label="RFI status"
            value={draft.status}
            onChange={(v) => setDraft((d) => ({ ...d, status: v }))}
            options={RFI_STATUSES.map((s) => [s, s])}
          />
          <FilterDropdown
            label="PMC inspection"
            value={draft.insp}
            onChange={(v) => setDraft((d) => ({ ...d, insp: v }))}
            options={[
              ["Completed", "Completed"],
              ["Pending", "Pending"],
            ]}
          />
          <FilterDropdown
            label="Classification"
            value={draft.cls}
            onChange={(v) => setDraft((d) => ({ ...d, cls: v }))}
            options={Object.keys(RISK_COLORS).map((k) => [k, k])}
          />

          <button
            type="button"
            onClick={applyFilters}
            className="h-8 shrink-0 whitespace-nowrap rounded-lg border border-[#8D1C36] bg-[#8D1C36] px-3 text-xs font-semibold text-white transition hover:bg-[#74152B]"
          >
            Apply filters
          </button>
          <button
            type="button"
            onClick={clearAllFilters}
            className="h-8 shrink-0 whitespace-nowrap rounded-lg border border-[#E6D9D6] bg-white px-3 text-xs font-semibold text-[#333] transition hover:bg-[#FBE9EE]"
          >
            Clear all
          </button>
        </div>

        {activeChips.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {activeChips.map((chip) => (
              <span
                key={chip.key}
                className="inline-flex items-center gap-1 rounded-full bg-[#FBE9EE] px-2.5 py-0.5 text-xs font-semibold text-[#8D1C36]"
              >
                {chip.label}
                <button
                  type="button"
                  onClick={() => removeFilterChip(chip.key)}
                  className="text-[#8D1C36] hover:opacity-70"
                  aria-label={`Remove ${chip.label}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </section>

      {/* Main Dashboard Grid */}
      <div className="grid grid-cols-12 gap-4">
        {/* Top Row: 7 Checklist Donut Cards */}
        <div className="col-span-12 grid grid-cols-2 gap-3.5 md:grid-cols-4 xl:grid-cols-7">
          {checklistStats.map((st) => (
            <ChecklistDonutCard
              key={st.i}
              title={TOP_CARD_NAMES[st.i]}
              stats={st}
              onNoClick={() =>
                applyRegisterPreset(
                  `${SHORT_NAMES[st.i]} – has No responses`,
                  (r) =>
                    r.cl.includes(st.i) &&
                    r.rows.some((x) => x.ci === st.i && x.a === "No")
                )
              }
            />
          ))}
        </div>

        {/* Row 2: 3 Overview Charts */}
        <RfiCard
          id="dist"
          title="Response distribution"
          className="col-span-12 lg:col-span-4"
          onExportCsv={() =>
            downloadCsv(
              [
                ["Response", "Count"],
                [
                  "No response (pending PMC inspections)",
                  totalPendingChecklists,
                ],
                ["NA", overallAgg.a],
                ["No", overallAgg.n],
                ["Yes", overallAgg.y],
              ],
              "apcrda-es-response-distribution.csv"
            )
          }
        >
          <ResponseDistributionChart
            agg={overallAgg}
            pendingCount={totalPendingChecklists}
          />
        </RfiCard>

        <RfiCard
          id="status"
          title="Compliance status"
          className="col-span-12 lg:col-span-4"
          onExportCsv={() =>
            downloadCsv(
              [
                ["Checklist", "Yes", "No", "NA", "Compliance %"],
                ...checklistStats.map((x) => [
                  TOP_CARD_NAMES[x.i],
                  x.y,
                  x.n,
                  x.a,
                  fmtPct(x.c),
                ]),
              ],
              "apcrda-es-compliance-status.csv"
            )
          }
        >
          <ComplianceStatusChart items={checklistStats} />
        </RfiCard>

        <RfiCard
          id="gauge"
          title="Overall compliance"
          className="col-span-12 lg:col-span-4"
        >
          <div className="flex h-full flex-col justify-between gap-2 text-center">
            <div className="my-auto pt-1">
              <ComplianceGauge value={overallAgg.c} />
              <p className="mt-1 text-[11px] font-medium text-[#6F6A69]">
                Previous period:{" "}
                <strong className="font-bold text-[#1A2744]">
                  {fmtPct(prevAgg.c)}
                </strong>
              </p>
            </div>

            <div className="grid grid-cols-4 gap-1.5 text-left">
              <div className="rounded-lg border border-[#F1E6E3] bg-[#FDF6F4]/70 px-2 py-1.5">
                <span className="block text-[10px] font-semibold text-[#6F6A69]">
                  Applicable
                </span>
                <span className="text-xs font-extrabold tabular-nums text-[#1A2744]">
                  {overallAgg.ap.toLocaleString()}
                </span>
              </div>
              <div className="rounded-lg border border-[#F1E6E3] bg-[#FDF6F4]/70 px-2 py-1.5">
                <span className="flex items-center gap-1 text-[10px] font-semibold text-[#6F6A69]">
                  <i
                    className="inline-block h-2 w-2 rounded-full"
                    style={{ backgroundColor: RFI_COLORS.y }}
                  />
                  Yes
                </span>
                <span className="text-xs font-extrabold tabular-nums text-[#2e9e6b]">
                  {overallAgg.y.toLocaleString()}
                </span>
              </div>
              <div className="rounded-lg border border-[#F1E6E3] bg-[#FDF6F4]/70 px-2 py-1.5">
                <span className="flex items-center gap-1 text-[10px] font-semibold text-[#6F6A69]">
                  <i
                    className="inline-block h-2 w-2 rounded-full"
                    style={{ backgroundColor: RFI_COLORS.n }}
                  />
                  No
                </span>
                <span className="text-xs font-extrabold tabular-nums text-[#d64545]">
                  {overallAgg.n.toLocaleString()}
                </span>
              </div>
              <div className="rounded-lg border border-[#F1E6E3] bg-[#FDF6F4]/70 px-2 py-1.5">
                <span className="flex items-center gap-1 text-[10px] font-semibold text-[#6F6A69]">
                  <i
                    className="inline-block h-2 w-2 rounded-full"
                    style={{ backgroundColor: RFI_COLORS.na }}
                  />
                  N/A
                </span>
                <span className="text-xs font-extrabold tabular-nums text-[#64748b]">
                  {overallAgg.a.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[10.5px] text-[#6F6A69]">
              <span className="inline-flex items-center gap-1">
                <i
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: RFI_COLORS.y }}
                />
                ≥90% Compliant
              </span>
              <span className="inline-flex items-center gap-1">
                <i
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: RFI_COLORS.am }}
                />
                80–89% Attention
              </span>
              <span className="inline-flex items-center gap-1">
                <i
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: RFI_COLORS.n }}
                />
                &lt;80% Critical
              </span>
            </div>
          </div>
        </RfiCard>

        {/* Row 3: Compliance Trend (4 cols) + Contractor Ranking (8 cols) */}
        <RfiCard
          id="trend"
          title="Compliance trend"
          className="col-span-12 lg:col-span-4"
          onExportCsv={() =>
            downloadCsv(
              [
                ["Month", "Compliance %", "Yes", "No"],
                ...monthlyTrend.keys.map((k, idx) => [
                  monthlyTrend.labels[idx],
                  fmtPct(monthlyTrend.values[idx].c),
                  monthlyTrend.values[idx].y,
                  monthlyTrend.values[idx].n,
                ]),
              ],
              "apcrda-es-compliance-trend.csv"
            )
          }
        >
          <MonthlyComplianceTrendChart
            labels={monthlyTrend.labels}
            values={monthlyTrend.values}
          />
        </RfiCard>

        <RfiCard
          id="contractor-rank"
          title="Contractor ranking"
          className="col-span-12 lg:col-span-8"
          tools={
            <button
              type="button"
              onClick={() => {
                setSortDir((d) => (d === 1 ? -1 : 1));
                setContractorSort({ key: null, dir: "asc" });
              }}
              className="rounded-lg border border-[#E6D9D6] bg-white px-2.5 py-1 text-xs font-semibold text-[#333] hover:bg-[#FBE9EE]"
            >
              {sortDir > 0 ? "Highest first" : "Lowest first"} ⇅
            </button>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="bg-[#FDF1EC] text-left text-[10.5px] font-bold uppercase text-[#8A1C2B]">
                  <SortableTh
                    label="Rank"
                    active={contractorSort.key === "rank"}
                    dir={contractorSort.dir}
                    onClick={() =>
                      setContractorSort((s) => toggleSortState(s, "rank"))
                    }
                    className="px-2.5 py-2.5"
                  />
                  <SortableTh
                    label="Contractor"
                    active={contractorSort.key === "contractor"}
                    dir={contractorSort.dir}
                    onClick={() =>
                      setContractorSort((s) => toggleSortState(s, "contractor"))
                    }
                    className="px-2.5 py-2.5"
                  />
                  <SortableTh
                    label="RFIs"
                    active={contractorSort.key === "rfi"}
                    dir={contractorSort.dir}
                    onClick={() =>
                      setContractorSort((s) => toggleSortState(s, "rfi"))
                    }
                    className="px-2.5 py-2.5"
                  />
                  <SortableTh
                    label="Projects"
                    active={contractorSort.key === "projects"}
                    dir={contractorSort.dir}
                    onClick={() =>
                      setContractorSort((s) => toggleSortState(s, "projects"))
                    }
                    className="px-2.5 py-2.5"
                  />
                  <SortableTh
                    label="Checklists"
                    active={contractorSort.key === "checklists"}
                    dir={contractorSort.dir}
                    onClick={() =>
                      setContractorSort((s) => toggleSortState(s, "checklists"))
                    }
                    className="px-2.5 py-2.5"
                  />
                  <SortableTh
                    label="Yes"
                    active={contractorSort.key === "yes"}
                    dir={contractorSort.dir}
                    onClick={() =>
                      setContractorSort((s) => toggleSortState(s, "yes"))
                    }
                    className="px-2.5 py-2.5"
                  />
                  <SortableTh
                    label="No"
                    active={contractorSort.key === "no"}
                    dir={contractorSort.dir}
                    onClick={() =>
                      setContractorSort((s) => toggleSortState(s, "no"))
                    }
                    className="px-2.5 py-2.5"
                  />
                  <SortableTh
                    label="NA"
                    active={contractorSort.key === "na"}
                    dir={contractorSort.dir}
                    onClick={() =>
                      setContractorSort((s) => toggleSortState(s, "na"))
                    }
                    className="px-2.5 py-2.5"
                  />
                  <SortableTh
                    label="Compliance"
                    active={contractorSort.key === "comp"}
                    dir={contractorSort.dir}
                    onClick={() =>
                      setContractorSort((s) => toggleSortState(s, "comp"))
                    }
                    className="px-2.5 py-2.5"
                  />
                  <SortableTh
                    label="RFIs with No"
                    active={contractorSort.key === "wno"}
                    dir={contractorSort.dir}
                    onClick={() =>
                      setContractorSort((s) => toggleSortState(s, "wno"))
                    }
                    className="px-2.5 py-2.5"
                  />
                  <SortableTh
                    label="Pending"
                    active={contractorSort.key === "pend"}
                    dir={contractorSort.dir}
                    onClick={() =>
                      setContractorSort((s) => toggleSortState(s, "pend"))
                    }
                    className="px-2.5 py-2.5"
                  />
                </tr>
              </thead>
              <tbody>
                {sortedContractors.length === 0 ? (
                  <tr>
                    <td
                      colSpan={11}
                      className="py-6 text-center text-xs text-[#6F6A69]"
                    >
                      No data for the selected filters.
                    </td>
                  </tr>
                ) : (
                  sortedContractors.map((x) => (
                    <tr
                      key={x.k.id}
                      className="border-b border-[#EEEAE9] hover:bg-[#F4F4F4]"
                    >
                      <td className="px-2 py-1.5">{x.rank}</td>
                      <td className="px-2 py-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setModal({
                              type: "contractor",
                              contractorId: x.k.id,
                            })
                          }
                          className="font-semibold text-[#1A4FD0] underline hover:text-[#123A9C]"
                        >
                          {x.k.n}
                        </button>
                      </td>
                      <td className="px-2 py-1.5">
                        <FieldCountButton
                          value={x.rfi}
                          onClick={() =>
                            setModal({
                              type: "contractorField",
                              contractorId: x.k.id,
                              field: "rfis",
                            })
                          }
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <FieldCountButton
                          value={x.projectCount}
                          onClick={() =>
                            setModal({
                              type: "contractorField",
                              contractorId: x.k.id,
                              field: "projects",
                            })
                          }
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <FieldCountButton
                          value={x.sub}
                          onClick={() =>
                            setModal({
                              type: "contractorField",
                              contractorId: x.k.id,
                              field: "checklists",
                            })
                          }
                        />
                      </td>
                      <td className="px-2 py-1.5 whitespace-nowrap">
                        <FieldCountButton
                          value={x.y}
                          className="font-bold text-[#2e9e6b]"
                          onClick={() =>
                            setModal({
                              type: "contractorField",
                              contractorId: x.k.id,
                              field: "yes",
                            })
                          }
                        />
                      </td>
                      <td className="px-2 py-1.5 whitespace-nowrap">
                        <FieldCountButton
                          value={x.n}
                          className="font-bold text-[#d64545]"
                          onClick={() =>
                            setModal({
                              type: "contractorField",
                              contractorId: x.k.id,
                              field: "no",
                            })
                          }
                        />
                      </td>
                      <td className="px-2 py-1.5 whitespace-nowrap">
                        <FieldCountButton
                          value={x.a}
                          className="font-bold text-[#9aa3b2]"
                          onClick={() =>
                            setModal({
                              type: "contractorField",
                              contractorId: x.k.id,
                              field: "na",
                            })
                          }
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <ComplianceBadge value={x.c} />
                      </td>
                      <td className="px-2 py-1.5">
                        <FieldCountButton
                          value={x.wno}
                          onClick={() =>
                            setModal({
                              type: "contractorField",
                              contractorId: x.k.id,
                              field: "rfisWithNo",
                            })
                          }
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <FieldCountButton
                          value={x.pend}
                          onClick={() =>
                            setModal({
                              type: "contractorField",
                              contractorId: x.k.id,
                              field: "pending",
                            })
                          }
                        />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </RfiCard>

        {/* Row 4: Frequent NOs (6) + No responses (6) */}
        <RfiCard
          id="failed-reqs"
          title="Frequent NOs"
          className="col-span-12 lg:col-span-6"
          onExportCsv={() =>
            downloadCsv(
              [
                ["Checklist", "Requirement", "No", "RFIs"],
                ...topFailedQuestions.map((x) => [
                  SHORT_NAMES[x.q.ci],
                  x.q.t,
                  x.n,
                  x.rfi,
                ]),
              ],
              "apcrda-es-failed-requirements.csv"
            )
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="bg-[#FDF1EC] text-left text-[10px] font-bold uppercase text-[#8A1C2B]">
                  <SortableTh
                    label="Rank"
                    active={failedReqSort.key === "rank"}
                    dir={failedReqSort.dir}
                    onClick={() =>
                      setFailedReqSort((s) => toggleSortState(s, "rank"))
                    }
                    className="px-1.5 py-2"
                  />
                  <SortableTh
                    label="Checklist"
                    active={failedReqSort.key === "checklist"}
                    dir={failedReqSort.dir}
                    onClick={() =>
                      setFailedReqSort((s) => toggleSortState(s, "checklist"))
                    }
                    className="px-1.5 py-2"
                  />
                  <SortableTh
                    label="Requirement"
                    active={failedReqSort.key === "req"}
                    dir={failedReqSort.dir}
                    onClick={() =>
                      setFailedReqSort((s) => toggleSortState(s, "req"))
                    }
                    className="px-1.5 py-2"
                  />
                  <SortableTh
                    label="Responses"
                    active={failedReqSort.key === "responses"}
                    dir={failedReqSort.dir}
                    onClick={() =>
                      setFailedReqSort((s) => toggleSortState(s, "responses"))
                    }
                    className="px-1.5 py-2"
                  />
                  <SortableTh
                    label="No"
                    active={failedReqSort.key === "no"}
                    dir={failedReqSort.dir}
                    onClick={() =>
                      setFailedReqSort((s) => toggleSortState(s, "no"))
                    }
                    className="px-1.5 py-2"
                  />
                  <SortableTh
                    label="No %"
                    active={failedReqSort.key === "noPct"}
                    dir={failedReqSort.dir}
                    onClick={() =>
                      setFailedReqSort((s) => toggleSortState(s, "noPct"))
                    }
                    className="px-1.5 py-2"
                  />
                  <SortableTh
                    label="RFIs"
                    active={failedReqSort.key === "rfi"}
                    dir={failedReqSort.dir}
                    onClick={() =>
                      setFailedReqSort((s) => toggleSortState(s, "rfi"))
                    }
                    className="px-1.5 py-2"
                  />
                  <SortableTh
                    label="Projects"
                    active={failedReqSort.key === "projects"}
                    dir={failedReqSort.dir}
                    onClick={() =>
                      setFailedReqSort((s) => toggleSortState(s, "projects"))
                    }
                    className="px-1.5 py-2"
                  />
                  <SortableTh
                    label="Contractors"
                    active={failedReqSort.key === "contractors"}
                    dir={failedReqSort.dir}
                    onClick={() =>
                      setFailedReqSort((s) => toggleSortState(s, "contractors"))
                    }
                    className="px-1.5 py-2"
                  />
                </tr>
              </thead>
              <tbody>
                {sortedFailedQuestions.length === 0 ? (
                  <tr>
                    <td
                      colSpan={9}
                      className="py-6 text-center text-xs text-[#6F6A69]"
                    >
                      No requirement marked No.
                    </td>
                  </tr>
                ) : (
                  sortedFailedQuestions.map((x) => (
                    <tr
                      key={x.q.id}
                      className="border-b border-[#EEEAE9] hover:bg-[#F4F4F4]"
                    >
                      <td className="px-1.5 py-2">{x.rank}</td>
                      <td className="px-1.5 py-2">{SHORT_NAMES[x.q.ci]}</td>
                      <td className="px-1.5 py-2">
                        {x.q.crit ? "⚠ " : ""}
                        {x.q.t}
                      </td>
                      <td className="px-1.5 py-2">{x.t}</td>
                      <td className="px-1.5 py-2">
                        <button
                          type="button"
                          onClick={() =>
                            setModal({
                              type: "questionNo",
                              questionId: x.q.id,
                            })
                          }
                          className="font-semibold text-[#1A4FD0] underline hover:text-[#123A9C]"
                        >
                          {x.n}
                        </button>
                      </td>
                      <td className="px-1.5 py-2 whitespace-nowrap">
                        {fmtPct(x.noPct)}
                      </td>
                      <td className="px-1.5 py-2">{x.rfi}</td>
                      <td className="px-1.5 py-2">{x.pj}</td>
                      <td className="px-1.5 py-2">{x.ct}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </RfiCard>

        <RfiCard
          id="na-bypass"
          title="Checklist bypass"
          className="col-span-12 lg:col-span-6"
          headerMeta={
            <span className="whitespace-nowrap rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#b45309]">
              All NA - {naBypassAnalysis.events.length} out of {Q0.rf.length} -{" "}
              {naBypassAnalysis.bypassPct.toFixed(1)}%
            </span>
          }
          tools={
            <div className="inline-flex rounded-lg border border-[#E6D9D6] bg-[#FDF6F4] p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setBypassTab("contractor")}
                className={cn(
                  "rounded-md px-2 py-0.5 transition",
                  bypassTab === "contractor"
                    ? "bg-[#8D1C36] text-white"
                    : "text-[#6F6A69] hover:text-[#1A1A1A]"
                )}
              >
                By Contractor
              </button>
              <button
                type="button"
                onClick={() => setBypassTab("rfis")}
                className={cn(
                  "rounded-md px-2 py-0.5 transition",
                  bypassTab === "rfis"
                    ? "bg-[#8D1C36] text-white"
                    : "text-[#6F6A69] hover:text-[#1A1A1A]"
                )}
              >
                Flagged RFIs
              </button>
            </div>
          }
          onExportCsv={() =>
            downloadCsv(
              [
                [
                  "RFI",
                  "Date",
                  "Project",
                  "Contractor",
                  "PMC",
                  "Checklist",
                  "Questions (All N/A)",
                  "Status",
                ],
                ...naBypassAnalysis.events.map((x) => [
                  x.r.no,
                  x.r.date,
                  x.r.p.n,
                  x.r.c.n,
                  x.r.m.n,
                  SHORT_NAMES[x.ci],
                  x.qCount,
                  x.r.st,
                ]),
              ],
              "apcrda-es-checklist-na-bypass.csv"
            )
          }
        >
          {naBypassAnalysis.checklistBreakdown.length > 0 && (
            <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
              {naBypassAnalysis.checklistBreakdown.map((item) => (
                <button
                  key={item.ci}
                  type="button"
                  onClick={() =>
                    applyRegisterPreset(
                      `${item.name} – All N/A bypass`,
                      (r) => {
                        const rows = r.rows.filter((x) => x.ci === item.ci);
                        return (
                          rows.length > 0 && rows.every((x) => x.a === "N/A")
                        );
                      }
                    )
                  }
                  title="Filter RFI register for All-N/A bypasses in this checklist"
                  className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50/80 px-2 py-0.5 text-[11px] font-medium text-amber-900 transition hover:bg-amber-100"
                >
                  <span>{item.name}:</span>
                  <strong className="font-bold text-[#b45309]">
                    {item.count}
                  </strong>
                </button>
              ))}
            </div>
          )}

          <div
            className={
              bypassTab === "contractor"
                ? "overflow-x-auto"
                : "max-h-[340px] overflow-auto"
            }
          >
            {bypassTab === "contractor" ? (
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="sticky top-0 bg-[#FDF1EC] text-left text-[10px] font-bold uppercase text-[#8A1C2B]">
                    <SortableTh
                      label="S.No"
                      active={bypassContractorSort.key === "sno"}
                      dir={bypassContractorSort.dir}
                      onClick={() =>
                        setBypassContractorSort((s) =>
                          toggleSortState(s, "sno")
                        )
                      }
                      className="px-2 py-2"
                    />
                    <SortableTh
                      label="Contractor"
                      active={bypassContractorSort.key === "contractor"}
                      dir={bypassContractorSort.dir}
                      onClick={() =>
                        setBypassContractorSort((s) =>
                          toggleSortState(s, "contractor")
                        )
                      }
                      className="px-2 py-2"
                    />
                    <SortableTh
                      label="All-N/A"
                      active={bypassContractorSort.key === "bypasses"}
                      dir={bypassContractorSort.dir}
                      onClick={() =>
                        setBypassContractorSort((s) =>
                          toggleSortState(s, "bypasses")
                        )
                      }
                      className="px-2 py-2"
                    />
                    <SortableTh
                      label="Flagged RFIs"
                      active={bypassContractorSort.key === "flaggedRfis"}
                      dir={bypassContractorSort.dir}
                      onClick={() =>
                        setBypassContractorSort((s) =>
                          toggleSortState(s, "flaggedRfis")
                        )
                      }
                      className="px-2 py-2"
                    />
                    <SortableTh
                      label="Total RFIs"
                      active={bypassContractorSort.key === "totalRfis"}
                      dir={bypassContractorSort.dir}
                      onClick={() =>
                        setBypassContractorSort((s) =>
                          toggleSortState(s, "totalRfis")
                        )
                      }
                      className="px-2 py-2"
                    />
                    <SortableTh
                      label="Bypass %"
                      active={bypassContractorSort.key === "rate"}
                      dir={bypassContractorSort.dir}
                      onClick={() =>
                        setBypassContractorSort((s) =>
                          toggleSortState(s, "rate")
                        )
                      }
                      className="px-2 py-2"
                    />
                  </tr>
                </thead>
                <tbody>
                  {sortedBypassContractors.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-6 text-center text-xs text-[#6F6A69]"
                      >
                        No checklists submitted with all N/A responses.
                      </td>
                    </tr>
                  ) : (
                    sortedBypassContractors.map((x) => (
                      <tr
                        key={x.c.id}
                        className="border-b border-[#EEEAE9] hover:bg-[#F4F4F4]"
                      >
                        <td className="px-2 py-2 font-semibold text-[#6F6A69]">
                          {x.sno}
                        </td>
                        <td className="px-2 py-2">
                          <button
                            type="button"
                            onClick={() =>
                              setModal({
                                type: "contractor",
                                contractorId: x.c.id,
                              })
                            }
                            className="font-semibold text-[#1A4FD0] underline hover:text-[#123A9C]"
                          >
                            {x.c.n}
                          </button>
                        </td>
                        <td className="px-2 py-2">
                          <FieldCountButton
                            value={x.bypasses}
                            className="font-bold text-[#d97706]"
                            onClick={() =>
                              setModal({
                                type: "contractorField",
                                contractorId: x.c.id,
                                field: "bypasses",
                              })
                            }
                          />
                        </td>
                        <td className="px-2 py-2">
                          <FieldCountButton
                            value={x.flaggedRfis}
                            onClick={() =>
                              setModal({
                                type: "contractorField",
                                contractorId: x.c.id,
                                field: "flaggedRfis",
                              })
                            }
                          />
                        </td>
                        <td className="px-2 py-2">
                          <FieldCountButton
                            value={x.totalRfis}
                            onClick={() =>
                              setModal({
                                type: "contractorField",
                                contractorId: x.c.id,
                                field: "rfis",
                              })
                            }
                          />
                        </td>
                        <td className="px-2 py-2 whitespace-nowrap font-semibold">
                          {x.rate.toFixed(1)}%
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            ) : (
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="sticky top-0 bg-[#FDF1EC] text-left text-[10px] font-bold uppercase text-[#8A1C2B]">
                    <SortableTh
                      label="S.No"
                      active={bypassRfiSort.key === "sno"}
                      dir={bypassRfiSort.dir}
                      onClick={() =>
                        setBypassRfiSort((s) => toggleSortState(s, "sno"))
                      }
                      className="px-2 py-2"
                    />
                    <SortableTh
                      label="RFI"
                      active={bypassRfiSort.key === "rfi"}
                      dir={bypassRfiSort.dir}
                      onClick={() =>
                        setBypassRfiSort((s) => toggleSortState(s, "rfi"))
                      }
                      className="px-2 py-2"
                    />
                    <SortableTh
                      label="Date"
                      active={bypassRfiSort.key === "date"}
                      dir={bypassRfiSort.dir}
                      onClick={() =>
                        setBypassRfiSort((s) => toggleSortState(s, "date"))
                      }
                      className="px-2 py-2"
                    />
                    <SortableTh
                      label="Contractor"
                      active={bypassRfiSort.key === "contractor"}
                      dir={bypassRfiSort.dir}
                      onClick={() =>
                        setBypassRfiSort((s) =>
                          toggleSortState(s, "contractor")
                        )
                      }
                      className="px-2 py-2"
                    />
                    <SortableTh
                      label="Checklist"
                      active={bypassRfiSort.key === "checklist"}
                      dir={bypassRfiSort.dir}
                      onClick={() =>
                        setBypassRfiSort((s) =>
                          toggleSortState(s, "checklist")
                        )
                      }
                      className="px-2 py-2"
                    />
                    <SortableTh
                      label="Qs (All N/A)"
                      active={bypassRfiSort.key === "qs"}
                      dir={bypassRfiSort.dir}
                      onClick={() =>
                        setBypassRfiSort((s) => toggleSortState(s, "qs"))
                      }
                      className="px-2 py-2"
                    />
                    <SortableTh
                      label="PMC"
                      active={bypassRfiSort.key === "pmc"}
                      dir={bypassRfiSort.dir}
                      onClick={() =>
                        setBypassRfiSort((s) => toggleSortState(s, "pmc"))
                      }
                      className="px-2 py-2"
                    />
                    <SortableTh
                      label="Status"
                      active={bypassRfiSort.key === "status"}
                      dir={bypassRfiSort.dir}
                      onClick={() =>
                        setBypassRfiSort((s) => toggleSortState(s, "status"))
                      }
                      className="px-2 py-2"
                    />
                  </tr>
                </thead>
                <tbody>
                  {sortedBypassEvents.length === 0 ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="py-6 text-center text-xs text-[#6F6A69]"
                      >
                        No checklists submitted with all N/A responses.
                      </td>
                    </tr>
                  ) : (
                    sortedBypassEvents.map((x) => (
                      <tr
                        key={`${x.r.id}-${x.ci}`}
                        className="border-b border-[#EEEAE9] hover:bg-[#F4F4F4]"
                      >
                        <td className="px-2 py-2 font-semibold text-[#6F6A69]">
                          {x.sno}
                        </td>
                        <td className="px-2 py-2">
                          <button
                            type="button"
                            onClick={() =>
                              setModal({ type: "rfi", rfiId: x.r.id })
                            }
                            className="font-semibold text-[#1A4FD0] underline hover:text-[#123A9C]"
                          >
                            {x.r.no}
                          </button>
                        </td>
                        <td className="px-2 py-2 whitespace-nowrap">
                          {x.r.date}
                        </td>
                        <td className="px-2 py-2">{x.r.c.n}</td>
                        <td className="px-2 py-2 font-medium text-[#b45309]">
                          {SHORT_NAMES[x.ci]}
                        </td>
                        <td className="px-2 py-2 font-bold text-[#6F6A69]">
                          {x.qCount}/{x.qCount}
                        </td>
                        <td className="px-2 py-2">{x.r.m.n}</td>
                        <td className="px-2 py-2">
                          <StatusBadge status={x.r.st} />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}
          </div>
        </RfiCard>

        {/* Row 5: Project Wise Heatmap */}
        <RfiCard
          id="project-wise"
          title="Project wise"
          className="col-span-12"
        >
          <div className="overflow-auto">
            <table className="w-full border-collapse text-[13px]">
              <thead>
                <tr className="bg-[#FDF1EC] text-[11px] font-bold uppercase text-[#8A1C2B]">
                  <SortableTh
                    label="Project"
                    active={projectWiseSort.key === "project"}
                    dir={projectWiseSort.dir}
                    onClick={() =>
                      setProjectWiseSort((s) => toggleSortState(s, "project"))
                    }
                    className="px-2.5 py-2.5 text-left"
                  />
                  {SHORT_NAMES.map((s, ci) => {
                    const colKey = `c${ci}` as ProjectWiseSortKey;
                    return (
                      <SortableTh
                        key={s}
                        label={s}
                        active={projectWiseSort.key === colKey}
                        dir={projectWiseSort.dir}
                        onClick={() =>
                          setProjectWiseSort((prev) =>
                            toggleSortState(prev, colKey)
                          )
                        }
                        className="px-2.5 py-2.5 text-center"
                      />
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {sortedProjectWiseRows.map(({ p, cells }) => (
                  <tr key={p.id}>
                    <td className="border-2 border-white px-2.5 py-2.5 font-medium text-[#222]">
                      <button
                        type="button"
                        onClick={() => filterByProject(p.id)}
                        className="text-left hover:text-[#1A4FD0] hover:underline"
                      >
                        {p.n.replace("Sample – ", "")}
                      </button>
                    </td>
                    {cells.map((cell, ci) => (
                      <td
                        key={ci}
                        onClick={() =>
                          applyRegisterPreset(
                            `${p.n} × ${SHORT_NAMES[ci]}`,
                            (r) => r.p.id === p.id && r.cl.includes(ci)
                          )
                        }
                        style={{ backgroundColor: complianceColor(cell.c) }}
                        className="cursor-pointer border-2 border-white px-2.5 py-2.5 text-center font-bold text-white transition hover:opacity-90"
                      >
                        {cell.c === null ? "–" : `${cell.c.toFixed(0)}%`}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </RfiCard>

        {/* Row 6: PMC Row (2 columns) */}
        <div className="col-span-12 grid grid-cols-1 gap-4 xl:grid-cols-2">
          <RfiCard
            id="pmc-perf"
            title="PMC performance"
          >
            <div className="max-h-[440px] overflow-auto">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="sticky top-0 bg-[#FDF1EC] text-left text-[10px] font-bold uppercase text-[#8A1C2B]">
                    <SortableTh
                      label="PMC"
                      active={pmcPerfSort.key === "pmc"}
                      dir={pmcPerfSort.dir}
                      onClick={() =>
                        setPmcPerfSort((s) => toggleSortState(s, "pmc"))
                      }
                      className="px-1.5 py-2"
                    />
                    <SortableTh
                      label="RFIs"
                      active={pmcPerfSort.key === "rfi"}
                      dir={pmcPerfSort.dir}
                      onClick={() =>
                        setPmcPerfSort((s) => toggleSortState(s, "rfi"))
                      }
                      className="px-1.5 py-2"
                    />
                    <SortableTh
                      label="Projects"
                      active={pmcPerfSort.key === "projects"}
                      dir={pmcPerfSort.dir}
                      onClick={() =>
                        setPmcPerfSort((s) => toggleSortState(s, "projects"))
                      }
                      className="px-1.5 py-2"
                    />
                    <SortableTh
                      label="Contractors"
                      active={pmcPerfSort.key === "contractors"}
                      dir={pmcPerfSort.dir}
                      onClick={() =>
                        setPmcPerfSort((s) => toggleSortState(s, "contractors"))
                      }
                      className="px-1.5 py-2"
                    />
                    <SortableTh
                      label="Yes"
                      active={pmcPerfSort.key === "yes"}
                      dir={pmcPerfSort.dir}
                      onClick={() =>
                        setPmcPerfSort((s) => toggleSortState(s, "yes"))
                      }
                      className="px-1.5 py-2"
                    />
                    <SortableTh
                      label="No"
                      active={pmcPerfSort.key === "no"}
                      dir={pmcPerfSort.dir}
                      onClick={() =>
                        setPmcPerfSort((s) => toggleSortState(s, "no"))
                      }
                      className="px-1.5 py-2"
                    />
                    <SortableTh
                      label="NA"
                      active={pmcPerfSort.key === "na"}
                      dir={pmcPerfSort.dir}
                      onClick={() =>
                        setPmcPerfSort((s) => toggleSortState(s, "na"))
                      }
                      className="px-1.5 py-2"
                    />
                    <SortableTh
                      label="Compliance"
                      active={pmcPerfSort.key === "comp"}
                      dir={pmcPerfSort.dir}
                      onClick={() =>
                        setPmcPerfSort((s) => toggleSortState(s, "comp"))
                      }
                      className="px-1.5 py-2"
                    />
                    <SortableTh
                      label="Top failed requirement"
                      active={pmcPerfSort.key === "topFail"}
                      dir={pmcPerfSort.dir}
                      onClick={() =>
                        setPmcPerfSort((s) => toggleSortState(s, "topFail"))
                      }
                      className="px-1.5 py-2"
                    />
                  </tr>
                </thead>
                <tbody>
                  {sortedPmcPerf.map((x) => (
                    <tr
                      key={x.k.id}
                      className="border-b border-[#EEEAE9] hover:bg-[#F4F4F4]"
                    >
                      <td className="px-1.5 py-2">{x.k.n}</td>
                      <td className="px-1.5 py-2">{x.rfi}</td>
                      <td className="px-1.5 py-2">{x.projectCount}</td>
                      <td className="px-1.5 py-2">{x.contractorCount}</td>
                      <td className="px-1.5 py-2 font-bold text-[#2e9e6b] whitespace-nowrap">
                        {x.y}
                      </td>
                      <td className="px-1.5 py-2 font-bold text-[#d64545] whitespace-nowrap">
                        {x.n}
                      </td>
                      <td className="px-1.5 py-2 font-bold text-[#9aa3b2] whitespace-nowrap">
                        {x.a}
                      </td>
                      <td className="px-1.5 py-2">
                        <ComplianceBadge value={x.c} compact />
                      </td>
                      <td className="px-1.5 py-2">
                        {x.topFailTitle || "–"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </RfiCard>

          <RfiCard
            id="pmc-insp"
            title="PMC inspection performance"
            onExportCsv={() =>
              downloadCsv(
                [
                  ["PMC", "Assigned", "Completed", "Pending"],
                  ...pmcInspectionStats.map((x) => [
                    x.m.n,
                    x.as,
                    x.cp,
                    x.pe,
                  ]),
                ],
                "apcrda-es-pmc-inspection.csv"
              )
            }
          >
            <div className="max-h-[440px] overflow-auto">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="sticky top-0 bg-[#FDF1EC] text-left text-[10px] font-bold uppercase text-[#8A1C2B]">
                    <SortableTh
                      label="PMC"
                      active={pmcInspSort.key === "pmc"}
                      dir={pmcInspSort.dir}
                      onClick={() =>
                        setPmcInspSort((s) => toggleSortState(s, "pmc"))
                      }
                      className="px-1.5 py-2"
                    />
                    <SortableTh
                      label="Assigned"
                      active={pmcInspSort.key === "as"}
                      dir={pmcInspSort.dir}
                      onClick={() =>
                        setPmcInspSort((s) => toggleSortState(s, "as"))
                      }
                      className="px-1.5 py-2"
                    />
                    <SortableTh
                      label="Completed"
                      active={pmcInspSort.key === "cp"}
                      dir={pmcInspSort.dir}
                      onClick={() =>
                        setPmcInspSort((s) => toggleSortState(s, "cp"))
                      }
                      className="px-1.5 py-2"
                    />
                    <SortableTh
                      label="Pending"
                      active={pmcInspSort.key === "pe"}
                      dir={pmcInspSort.dir}
                      onClick={() =>
                        setPmcInspSort((s) => toggleSortState(s, "pe"))
                      }
                      className="px-1.5 py-2"
                    />
                    <SortableTh
                      label="Approved"
                      active={pmcInspSort.key === "ap"}
                      dir={pmcInspSort.dir}
                      onClick={() =>
                        setPmcInspSort((s) => toggleSortState(s, "ap"))
                      }
                      className="px-1.5 py-2"
                    />
                    <SortableTh
                      label="Rejected"
                      active={pmcInspSort.key === "rj"}
                      dir={pmcInspSort.dir}
                      onClick={() =>
                        setPmcInspSort((s) => toggleSortState(s, "rj"))
                      }
                      className="px-1.5 py-2"
                    />
                    <SortableTh
                      label="Avg days"
                      active={pmcInspSort.key === "avg"}
                      dir={pmcInspSort.dir}
                      onClick={() =>
                        setPmcInspSort((s) => toggleSortState(s, "avg"))
                      }
                      className="px-1.5 py-2"
                    />
                    <SortableTh
                      label="Duration"
                      active={pmcInspSort.key === "mx"}
                      dir={pmcInspSort.dir}
                      onClick={() =>
                        setPmcInspSort((s) => toggleSortState(s, "mx"))
                      }
                      className="px-1.5 py-2"
                    />
                    <SortableTh
                      label="Beyond SLA"
                      active={pmcInspSort.key === "sla"}
                      dir={pmcInspSort.dir}
                      onClick={() =>
                        setPmcInspSort((s) => toggleSortState(s, "sla"))
                      }
                      className="px-1.5 py-2"
                    />
                  </tr>
                </thead>
                <tbody>
                  {sortedPmcInsp.map((x) => (
                    <tr
                      key={x.m.id}
                      className="border-b border-[#EEEAE9] hover:bg-[#F4F4F4]"
                    >
                      <td className="px-1.5 py-2">{x.m.n}</td>
                      <td className="px-1.5 py-2">{x.as}</td>
                      <td className="px-1.5 py-2">{x.cp}</td>
                      <td className="px-1.5 py-2">{x.pe}</td>
                      <td className="px-1.5 py-2">{x.ap}</td>
                      <td className="px-1.5 py-2">{x.rj}</td>
                      <td className="px-1.5 py-2">
                        {x.avg === null ? "N/A" : x.avg.toFixed(1)}
                      </td>
                      <td className="px-1.5 py-2">
                        {x.mx === null ? "N/A" : x.mx}
                      </td>
                      <td className="px-1.5 py-2">
                        {x.sla ? (
                          <b className="text-[#d64545]">{x.sla}</b>
                        ) : (
                          0
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </RfiCard>
        </div>

        {/* Row 7: RFI Register */}
        <div ref={registerRef} className="col-span-12">
          <RfiCard
            id="rfi-register"
            title="RFI register"
            tools={
              <div className="flex flex-nowrap items-center justify-end gap-1.5 overflow-x-auto">
                <select
                  aria-label="Filter by Project"
                  value={regProject}
                  onChange={(e) => {
                    setRegProject(e.target.value);
                    setRegPage(0);
                  }}
                  className="h-8 w-[118px] shrink-0 rounded-lg border border-[#E2D6D3] bg-white px-2 text-xs font-medium text-[#222] outline-none focus:border-[#8D1C36]"
                >
                  <option value="">All Projects</option>
                  {RFI_PROJECTS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.n}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by Contractor"
                  value={regContractor}
                  onChange={(e) => {
                    setRegContractor(e.target.value);
                    setRegPage(0);
                  }}
                  className="h-8 w-[126px] shrink-0 rounded-lg border border-[#E2D6D3] bg-white px-2 text-xs font-medium text-[#222] outline-none focus:border-[#8D1C36]"
                >
                  <option value="">All Contractors</option>
                  {RFI_CONTRACTORS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.n}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by PMC"
                  value={regPmc}
                  onChange={(e) => {
                    setRegPmc(e.target.value);
                    setRegPage(0);
                  }}
                  className="h-8 w-[104px] shrink-0 rounded-lg border border-[#E2D6D3] bg-white px-2 text-xs font-medium text-[#222] outline-none focus:border-[#8D1C36]"
                >
                  <option value="">All PMCs</option>
                  {RFI_PMCS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.n}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by RFI status"
                  value={regStatus}
                  onChange={(e) => {
                    setRegStatus(e.target.value);
                    setRegPage(0);
                  }}
                  className="h-8 w-[108px] shrink-0 rounded-lg border border-[#E2D6D3] bg-white px-2 text-xs font-medium text-[#222] outline-none focus:border-[#8D1C36]"
                >
                  <option value="">All Statuses</option>
                  {RFI_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by Responses"
                  value={regRespFilter}
                  onChange={(e) => {
                    setRegRespFilter(
                      e.target.value as "" | "no" | "zero" | "pend"
                    );
                    setRegPage(0);
                  }}
                  className="h-8 w-[122px] shrink-0 rounded-lg border border-[#E2D6D3] bg-white px-2 text-xs font-medium text-[#222] outline-none focus:border-[#8D1C36]"
                >
                  <option value="">All Responses</option>
                  <option value="no">Has No</option>
                  <option value="zero">Zero No</option>
                  <option value="pend">Pending inspection</option>
                </select>

                <div className="relative shrink-0">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6F6A69]" />
                  <input
                    type="text"
                    value={regSearch}
                    onChange={(e) => {
                      setRegSearch(e.target.value);
                      setRegPage(0);
                    }}
                    placeholder="Search RFI, contractor, project..."
                    aria-label="Search RFI, contractor, project"
                    className="h-8 w-[180px] rounded-lg border border-[#E2D6D3] bg-white pl-7 pr-2.5 text-xs font-normal text-[#222] outline-none focus:border-[#8D1C36]"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const zero = { y: 0, n: 0, a: 0 };
                    downloadCsv(
                      [
                        [
                          "RFI",
                          "Date",
                          "Project",
                          "Work",
                          "Contractor",
                          "PMC",
                          "Checklists",
                          "Yes",
                          "No",
                          "N/A",
                          "Compliance",
                          "RFI status",
                          "Inspection",
                        ],
                        ...registerFiltered.map((r) => {
                          const b = Q0.by.get(r) || zero;
                          return [
                            r.no,
                            r.date,
                            r.p.n,
                            r.w,
                            r.c.n,
                            r.m.n,
                            r.cl.map((i) => SHORT_NAMES[i]).join("; "),
                            b.y,
                            b.n,
                            b.a,
                            fmtPct(
                              b.y + b.n ? (b.y / (b.y + b.n)) * 100 : null
                            ),
                            r.st,
                            r.i.s,
                          ];
                        }),
                      ],
                      "apcrda-rfi-register.csv"
                    );
                  }}
                  className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#8D1C36] bg-[#8D1C36] px-3 text-xs font-semibold text-white transition hover:bg-[#74152B]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export
                </button>
              </div>
            }
          >
            {regPreset && (
              <div className="mb-2 flex items-center">
                <span className="inline-flex h-7 items-center gap-1.5 rounded-full bg-[#FBE9EE] px-2.5 text-xs font-semibold text-[#8D1C36]">
                  {regPreset.label}
                  <button
                    type="button"
                    onClick={() => setRegPreset(null)}
                    aria-label="Clear preset"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              </div>
            )}

            <div className="max-h-[560px] overflow-auto">
              <table className="w-full border-collapse text-[13px]">
                <thead>
                  <tr className="sticky top-0 bg-[#FDF1EC] text-left text-[11px] font-bold uppercase text-[#8A1C2B]">
                    {(
                      [
                        ["no", "RFI"],
                        ["date", "Date"],
                        ["p", "Project"],
                        ["w", "Work description"],
                        ["c", "Contractor"],
                        ["m", "PMC"],
                        ["cl", "Checklists"],
                        ["qs", "Qs"],
                        ["y", "Yes"],
                        ["n", "No"],
                        ["a", "N/A"],
                        ["comp", "Compliance"],
                        ["risk", "Risk"],
                        ["st", "RFI status"],
                        ["insp", "Inspection"],
                      ] as [RegisterSortKey, string][]
                    ).map(([key, label]) => (
                      <SortableTh
                        key={key}
                        label={label}
                        active={regSort.key === key}
                        dir={regSort.dir}
                        onClick={() => toggleRegisterSort(key)}
                      />
                    ))}
                    <th className="border-b-2 border-[#8D1C36] px-2 py-2.5" />
                  </tr>
                </thead>
                <tbody>
                  {regPageRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={16}
                        className="py-8 text-center text-xs text-[#6F6A69]"
                      >
                        No RFIs match.
                      </td>
                    </tr>
                  ) : (
                    regPageRows.map((r) => {
                      const b = Q0.by.get(r) || { y: 0, n: 0, a: 0 };
                      const hasCrit = r.rows.some(
                        (x) => x.q.crit && x.a === "No"
                      );
                      const comp =
                        b.y + b.n ? (b.y / (b.y + b.n)) * 100 : null;
                      return (
                        <tr
                          key={r.id}
                          className="border-b border-[#EEEAE9] hover:bg-[#F4F4F4]"
                        >
                          <td className="px-2 py-2.5 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() =>
                                setModal({ type: "rfi", rfiId: r.id })
                              }
                              className="font-semibold text-[#1A4FD0] underline hover:text-[#123A9C]"
                            >
                              {r.no}
                            </button>
                          </td>
                          <td className="px-2 py-2.5 whitespace-nowrap">
                            {r.date}
                          </td>
                          <td className="px-2 py-2.5">{r.p.n}</td>
                          <td className="px-2 py-2.5">{r.w}</td>
                          <td className="px-2 py-2.5 whitespace-nowrap">
                            {r.c.n}
                          </td>
                          <td className="px-2 py-2.5 whitespace-nowrap">
                            {r.m.n}
                          </td>
                          <td className="px-2 py-2.5">
                            {r.cl.map((i) => SHORT_NAMES[i]).join(", ")}
                          </td>
                          <td className="px-2 py-2.5">{b.y + b.n + b.a}</td>
                          <td className="px-2 py-2.5 font-bold text-[#2e9e6b]">
                            {b.y}
                          </td>
                          <td className="px-2 py-2.5 font-bold text-[#d64545]">
                            {b.n}
                            {hasCrit ? " ⚠" : ""}
                          </td>
                          <td className="px-2 py-2.5 font-bold text-[#9aa3b2]">
                            {b.a}
                          </td>
                          <td className="px-2 py-2.5">
                            <ComplianceBadge value={comp} />
                          </td>
                          <td className="px-2 py-2.5">
                            <RiskBadge noCount={b.n} />
                          </td>
                          <td className="px-2 py-2.5">
                            <StatusBadge status={r.st} />
                          </td>
                          <td className="px-2 py-2.5">
                            <StatusBadge status={r.i.s} />
                          </td>
                          <td className="px-2 py-2.5">
                            <button
                              type="button"
                              onClick={() =>
                                setModal({ type: "rfi", rfiId: r.id })
                              }
                              className="rounded-lg border border-[#E6D9D6] bg-white px-2.5 py-1 text-xs font-semibold text-[#333] hover:bg-[#FBE9EE]"
                            >
                              View
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[#6F6A69]">
              <span>
                {registerFiltered.length} RFIs · page {regSafePage + 1} of{" "}
                {regTotalPages}
              </span>
              <button
                type="button"
                disabled={regSafePage <= 0}
                onClick={() => setRegPage((p) => Math.max(0, p - 1))}
                className="rounded-lg border border-[#E6D9D6] bg-white px-2.5 py-1 text-xs font-semibold text-[#333] hover:bg-[#FBE9EE] disabled:opacity-40"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={regSafePage >= regTotalPages - 1}
                onClick={() =>
                  setRegPage((p) => Math.min(regTotalPages - 1, p + 1))
                }
                className="rounded-lg border border-[#E6D9D6] bg-white px-2.5 py-1 text-xs font-semibold text-[#333] hover:bg-[#FBE9EE] disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </RfiCard>
        </div>
      </div>

      {/* Drill-down Modals (RFI Detail, Contractor Profile, Field Wizard, No Responses List) */}
      <RfiDrilldownModal
        modal={modal}
        queryResult={Q0}
        bypassEvents={naBypassAnalysis.events}
        onClose={() => setModal(null)}
        onOpenRfi={(rfiId) => setModal({ type: "rfi", rfiId })}
      />
    </div>
  );
}

/* ==================== Subcomponents ==================== */

function FilterDropdown({
  label,
  value,
  onChange,
  options,
  includeAll = true,
  className,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  options: [string, string][];
  includeAll?: boolean;
  className?: string;
}) {
  return (
    <label
      className={cn(
        "flex min-w-[84px] flex-[1_1_90px] flex-col gap-0.5 text-[10.5px] font-bold text-[#6F6A69]",
        className
      )}
    >
      <span className="truncate">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-8 w-full rounded-lg border border-[#E2D6D3] bg-white px-1.5 text-xs font-normal text-[#222] outline-none focus:border-[#8D1C36]"
      >
        {includeAll && <option value="">All</option>}
        {options.map(([val, text]) => (
          <option key={val} value={val}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}

function RfiCard({
  title,
  headerMeta,
  className,
  onExportCsv,
  tools,
  children,
}: {
  id: string;
  title: string;
  headerMeta?: React.ReactNode;
  className?: string;
  onExportCsv?: () => void;
  tools?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section
      className={cn(
        "flex min-w-0 flex-col rounded-[14px] border border-[#F1E6E3] bg-white p-4 shadow-[0_1px_8px_rgba(120,40,40,0.08)] transition hover:shadow-[0_3px_14px_rgba(120,40,40,0.12)]",
        className
      )}
    >
      <header className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-b border-dashed border-[#E6D9D6] pb-2">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1">
          <h3 className="shrink-0 whitespace-nowrap text-[14px] font-bold text-[#1A1A1A]">
            {title}
          </h3>
          {headerMeta}
        </div>
        {(tools || onExportCsv) && (
          <div className="flex min-w-0 items-center justify-end gap-1">
            {tools}
            {onExportCsv && (
              <button
                type="button"
                title="Export CSV"
                onClick={onExportCsv}
                className="grid h-7 w-7 place-items-center rounded-lg border border-[#E6D9D6] bg-white text-[#333] hover:bg-[#FBE9EE]"
              >
                <Download className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}
      </header>
      <div className="flex flex-1 flex-col">{children}</div>
    </section>
  );
}

function roundedSectorPath(
  cx: number,
  cy: number,
  ri: number,
  ro: number,
  a0: number,
  a1: number,
  cornerRadius: number
): string {
  const da = a1 - a0;
  const pt = (ang: number, rad: number) =>
    `${(cx + rad * Math.cos(ang)).toFixed(2)},${(cy + rad * Math.sin(ang)).toFixed(2)}`;

  if (da >= Math.PI * 1.999) {
    return [
      `M${cx},${cy - ro}`,
      `A${ro},${ro} 0 1 1 ${cx},${cy + ro}`,
      `A${ro},${ro} 0 1 1 ${cx},${cy - ro}`,
      `M${cx},${cy - ri}`,
      `A${ri},${ri} 0 1 0 ${cx},${cy + ri}`,
      `A${ri},${ri} 0 1 0 ${cx},${cy - ri}Z`,
    ].join(" ");
  }

  const maxAngleCr =
    da < Math.PI
      ? (0.85 * ri * Math.sin(da / 2)) / (1 - Math.sin(da / 2))
      : cornerRadius;
  const cr = Math.max(0, Math.min(cornerRadius, (ro - ri) / 2, maxAngleCr));

  if (cr < 0.4) {
    const largeArc = da > Math.PI ? 1 : 0;
    return `M${pt(a0, ro)} A${ro},${ro} 0 ${largeArc} 1 ${pt(a1, ro)} L${pt(a1, ri)} A${ri},${ri} 0 ${largeArc} 0 ${pt(a0, ri)}Z`;
  }

  const rco = ro - cr;
  const rci = ri + cr;
  const thetaO = Math.asin(cr / rco);
  const thetaI = Math.asin(cr / rci);
  const outerArc = da - 2 * thetaO;
  const innerArc = da - 2 * thetaI;

  const solt = pt(a0, rco * Math.cos(thetaO));
  const soct = pt(a0 + thetaO, ro);
  const eoct = pt(a1 - thetaO, ro);
  const eolt = pt(a1, rco * Math.cos(thetaO));
  const eilt = pt(a1, rci * Math.cos(thetaI));
  const eict = pt(a1 - thetaI, ri);
  const sict = pt(a0 + thetaI, ri);
  const silt = pt(a0, rci * Math.cos(thetaI));

  return [
    `M${solt}`,
    `A${cr.toFixed(2)},${cr.toFixed(2)} 0 0 1 ${soct}`,
    `A${ro},${ro} 0 ${outerArc > Math.PI ? 1 : 0} 1 ${eoct}`,
    `A${cr.toFixed(2)},${cr.toFixed(2)} 0 0 1 ${eolt}`,
    `L${eilt}`,
    `A${cr.toFixed(2)},${cr.toFixed(2)} 0 0 1 ${eict}`,
    `A${ri},${ri} 0 ${innerArc > Math.PI ? 1 : 0} 0 ${sict}`,
    `A${cr.toFixed(2)},${cr.toFixed(2)} 0 0 1 ${silt}Z`,
  ].join(" ");
}

function ChecklistDonutCard({
  title,
  stats,
  onNoClick,
}: {
  title: string;
  stats: CountsSummary;
  onNoClick: () => void;
}) {
  const R = 88;
  const r = 62;

  const slices: { label: string; value: number; color: string }[] = [
    { label: "Yes", value: stats.y, color: TOP_CHART_COLORS.y },
    { label: "No", value: stats.n, color: TOP_CHART_COLORS.n },
    { label: "NA", value: stats.a, color: TOP_CHART_COLORS.na },
  ];

  const nonZeroCount = slices.filter((s) => s.value > 0).length;
  const gap = nonZeroCount > 1 ? 0.03 : 0;

  let startAngle = -Math.PI / 2;
  const paths = slices
    .map((s) => {
      const frac = stats.t ? s.value / stats.t : 0;
      if (!frac) return null;
      const sweep = frac * 2 * Math.PI;
      const endAngle = startAngle + sweep;
      const a0 = startAngle + gap / 2;
      const a1 = endAngle - gap / 2;
      startAngle = endAngle;
      if (a1 <= a0) return null;
      const d = roundedSectorPath(100, 100, r, R, a0, a1, 5);
      return (
        <path
          key={s.label}
          d={d}
          fill={s.color}
          stroke="#FFFFFF"
          strokeWidth={1.5}
        >
          <title>{`${s.label}: ${s.value}`}</title>
        </path>
      );
    })
    .filter(Boolean);

  return (
    <section className="flex min-w-0 flex-col rounded-[14px] border border-[#F1E6E3] bg-white p-3.5 shadow-[0_1px_8px_rgba(120,40,40,0.08)]">
      <h3 className="mb-2 min-h-[2.7em] border-b border-dashed border-[#ECE3E1] pb-1.5 text-[13.5px] font-bold text-[#1A1A1A]">
        {title}
      </h3>
      <svg viewBox="0 0 200 200" className="mx-auto block w-full max-w-[165px]">
        {!stats.t ? (
          <circle
            cx={100}
            cy={100}
            r={73}
            fill="none"
            stroke="#DDE3EE"
            strokeWidth={28}
          />
        ) : (
          paths
        )}
        <text
          x={100}
          y={98}
          textAnchor="middle"
          className="fill-[#1A1A1A] text-[18px] font-extrabold"
        >
          {stats.t.toLocaleString()}
        </text>
        <text
          x={100}
          y={118}
          textAnchor="middle"
          className="fill-[#1A1A1A] text-[13px] font-bold"
        >
          Responses
        </text>
      </svg>

      <div className="my-2 flex flex-wrap justify-center gap-x-2.5 gap-y-0.5 text-[11px] text-[#444]">
        <span className="inline-flex items-center gap-1">
          <i
            className="inline-block h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: TOP_CHART_COLORS.y }}
          />
          Yes: {stats.y}
        </span>
        <span className="inline-flex items-center gap-1">
          <i
            className="inline-block h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: TOP_CHART_COLORS.na }}
          />
          NA: {stats.a}
        </span>
      </div>

      <button
        type="button"
        onClick={onNoClick}
        title="List RFIs with No responses"
        className="mt-auto rounded-lg border-[1.5px] border-[#F28C2E] bg-white px-1 py-1.5 text-center transition hover:-translate-y-0.5"
      >
        <span className="block text-[11px] font-extrabold tracking-wide text-[#7A1F1F]">
          NO
        </span>
        <b className="block text-[26px] font-extrabold leading-[1.15] text-[#7A1F1F]">
          {stats.n}
        </b>
      </button>
    </section>
  );
}

function ResponseDistributionChart({
  agg,
  pendingCount,
}: {
  agg: CountsSummary;
  pendingCount: number;
}) {
  const W = 560;
  const H = 330;
  const pl = 86;
  const pr = 44;
  const pt = 10;
  const pb = 30;
  const items: [string, number, string][] = [
    ["No response", pendingCount, TOP_CHART_COLORS.pe],
    ["NA", agg.a, TOP_CHART_COLORS.na],
    ["No", agg.n, TOP_CHART_COLORS.n],
    ["Yes", agg.y, TOP_CHART_COLORS.y],
  ];
  const { max, st } = niceTicks(
    Math.max(...items.map((x) => x[1])),
    5,
    true
  );
  const bw = (H - pt - pb) / items.length;
  const xs = (v: number) => pl + (v / max) * (W - pl - pr);

  const ticks: number[] = [];
  for (let v = 0; v <= max + 1e-9; v += st) ticks.push(v);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
      {ticks.map((v) => (
        <g key={v}>
          <line
            x1={xs(v)}
            x2={xs(v)}
            y1={pt}
            y2={H - pb}
            stroke="#E4E8F2"
          />
          <text
            x={xs(v)}
            y={H - pb + 16}
            textAnchor="middle"
            className="fill-[#5D6B85] text-[10px]"
          >
            {Math.round(v).toLocaleString()}
          </text>
        </g>
      ))}
      <line x1={pl} x2={pl} y1={pt} y2={H - pb} stroke="#1A2744" />
      <line x1={pl} x2={W - pr} y1={H - pb} y2={H - pb} stroke="#1A2744" />
      {items.map(([label, val, color], i) => {
        const cy = pt + bw * (i + 0.5);
        const h = Math.min(22, bw * 0.4);
        return (
          <g key={label}>
            <text
              x={pl - 8}
              y={cy + 4}
              textAnchor="end"
              className="fill-[#3A4660] text-[12px]"
            >
              {label}
            </text>
            <rect
              x={pl}
              y={cy - h / 2}
              width={Math.max(0, xs(val) - pl)}
              height={h}
              rx={5}
              ry={5}
              fill={color}
            >
              <title>{`${label}: ${val}`}</title>
            </rect>
            <text
              x={xs(val) + 6}
              y={cy + 4}
              className="fill-[#3A4660] text-[12px]"
            >
              {val.toLocaleString()}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function ComplianceStatusChart({
  items,
}: {
  items: (CountsSummary & { i: number })[];
}) {
  const W = 560;
  const H = 360;
  const pl = 104;
  const pr = 48;
  const pt = 44;
  const pb = 34;
  const bw = (H - pt - pb) / items.length;
  const { max, st } = niceTicks(
    Math.max(...items.map((x) => x.n)),
    5,
    true
  );
  const xb = (v: number) => pl + (v / 100) * (W - pl - pr);
  const xr = (v: number) => pl + (v / max) * (W - pl - pr);

  const noTicks: number[] = [];
  for (let v = 0; v <= max + 1e-9; v += st) noTicks.push(v);

  return (
    <>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
        <text
          x={(pl + W - pr) / 2}
          y={12}
          textAnchor="middle"
          className="fill-[#5D6B85] text-[10px]"
        >
          No responses
        </text>
        {[0, 20, 40, 60, 80, 100].map((v) => (
          <g key={v}>
            <line
              x1={xb(v)}
              x2={xb(v)}
              y1={pt}
              y2={H - pb}
              stroke="#E4E8F2"
            />
            <text
              x={xb(v)}
              y={H - pb + 16}
              textAnchor="middle"
              className="fill-[#5D6B85] text-[10px]"
            >
              {v}%
            </text>
          </g>
        ))}
        {noTicks.map((v) => (
          <text
            key={v}
            x={xr(v)}
            y={pt - 8}
            textAnchor="middle"
            className="fill-[#5D6B85] text-[10px]"
          >
            {Math.round(v)}
          </text>
        ))}
        <line x1={pl} x2={W - pr} y1={H - pb} y2={H - pb} stroke="#1A2744" />
        {items.map((x, i) => {
          const cy = pt + bw * (i + 0.5);
          const lines = TOP_CARD_MULTILINE[x.i];
          const y0 = cy - (lines.length - 1) * 6 + 4;
          return (
            <g key={x.i}>
              <text textAnchor="end" className="fill-[#5D6B85] text-[10px]">
                {lines.map((t, k) => (
                  <tspan key={k} x={pl - 8} y={y0 + k * 12}>
                    {t}
                  </tspan>
                ))}
              </text>
              {x.c !== null ? (
                <>
                  <rect
                    x={pl}
                    y={cy - 11}
                    width={xb(x.c) - pl}
                    height={10}
                    rx={4}
                    ry={4}
                    fill={TOP_CHART_COLORS.bl}
                  >
                    <title>{`${TOP_CARD_NAMES[x.i]} compliance: ${fmtPct(x.c)}`}</title>
                  </rect>
                  <text
                    x={xb(x.c) + 5}
                    y={cy - 2}
                    className="fill-[#5D6B85] text-[10px]"
                  >
                    {x.c.toFixed(0)}%
                  </text>
                </>
              ) : (
                <text
                  x={pl + 5}
                  y={cy - 2}
                  className="fill-[#5D6B85] text-[10px]"
                >
                  N/A
                </text>
              )}
              {x.n > 0 && (
                <>
                  <rect
                    x={pl}
                    y={cy + 1}
                    width={xr(x.n) - pl}
                    height={10}
                    rx={4}
                    ry={4}
                    fill={TOP_CHART_COLORS.n}
                  >
                    <title>{`${TOP_CARD_NAMES[x.i]} No: ${x.n}`}</title>
                  </rect>
                  <text
                    x={xr(x.n) + 5}
                    y={cy + 10}
                    className="fill-[#5D6B85] text-[10px]"
                  >
                    {x.n}
                  </text>
                </>
              )}
            </g>
          );
        })}
      </svg>
      <div className="mt-1 flex flex-wrap justify-center gap-3 text-xs text-[#6F6A69]">
        <span className="inline-flex items-center gap-1.5">
          <i
            className="inline-block h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: TOP_CHART_COLORS.bl }}
          />
          Compliance %
        </span>
        <span className="inline-flex items-center gap-1.5">
          <i
            className="inline-block h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: TOP_CHART_COLORS.n }}
          />
          No responses (count)
        </span>
      </div>
    </>
  );
}

function MonthlyComplianceTrendChart({
  labels,
  values,
}: {
  labels: string[];
  values: CountsSummary[];
}) {
  const data = labels.map((label, i) => {
    const a = values[i];
    return {
      label,
      compliance: a?.c !== null && a?.c !== undefined ? Number(a.c.toFixed(1)) : null,
      y: a?.y ?? 0,
      n: a?.n ?? 0,
      a: a?.a ?? 0,
    };
  });

  const validPoints = data.filter(
    (d): d is typeof d & { compliance: number } => d.compliance !== null
  );

  if (validPoints.length === 0) {
    return (
      <div className="grid h-[260px] place-items-center text-xs text-[#6F6A69]">
        No monthly compliance data for the selected filters.
      </div>
    );
  }

  const latest = validPoints[validPoints.length - 1];
  const prev = validPoints.length > 1 ? validPoints[validPoints.length - 2] : null;
  const delta = prev ? latest.compliance - prev.compliance : null;
  const avg =
    validPoints.reduce((sum, d) => sum + d.compliance, 0) / validPoints.length;

  return (
    <div className="flex h-full flex-col justify-between gap-2">
      {/* Compact KPI summary strip */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-lg border border-[#F1E6E3] bg-[#FDF6F4]/70 px-2.5 py-1.5">
          <p className="text-[10px] font-bold uppercase tracking-wide text-[#6F6A69]">
            Latest ({latest.label})
          </p>
          <p
            className="text-sm font-extrabold tabular-nums"
            style={{ color: complianceColor(latest.compliance) }}
          >
            {latest.compliance.toFixed(1)}%
          </p>
        </div>

        <div className="rounded-lg border border-[#F1E6E3] bg-[#FDF6F4]/70 px-2.5 py-1.5">
          <p className="text-[10px] font-bold uppercase tracking-wide text-[#6F6A69]">
            vs Prev Month
          </p>
          <p
            className={cn(
              "text-sm font-extrabold tabular-nums",
              delta === null
                ? "text-[#6F6A69]"
                : delta >= 0
                  ? "text-[#2e9e6b]"
                  : "text-[#d64545]"
            )}
          >
            {delta === null
              ? "—"
              : `${delta >= 0 ? "+" : ""}${delta.toFixed(1)}%`}
          </p>
        </div>

        <div className="rounded-lg border border-[#F1E6E3] bg-[#FDF6F4]/70 px-2.5 py-1.5">
          <p className="text-[10px] font-bold uppercase tracking-wide text-[#6F6A69]">
            Period Avg
          </p>
          <p className="text-sm font-extrabold tabular-nums text-[#1A2744]">
            {avg.toFixed(1)}%
          </p>
        </div>
      </div>

      {/* Color-coded rounded column bars + smooth trend spline */}
      <div className="h-[235px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={data}
            margin={{ top: 18, right: 8, left: -18, bottom: 4 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="#E4E8F2"
            />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={{ stroke: "#CBD5E1" }}
              tick={{ fontSize: 10, fill: "#5D6B85" }}
              interval={0}
              angle={labels.length > 7 ? -30 : 0}
              textAnchor={labels.length > 7 ? "end" : "middle"}
              height={labels.length > 7 ? 42 : 24}
            />
            <YAxis
              domain={[0, 100]}
              ticks={[0, 25, 50, 75, 90, 100]}
              tickFormatter={(v: number) => `${v}%`}
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 10, fill: "#5D6B85" }}
            />
            <ReferenceLine
              y={90}
              stroke="#2e9e6b"
              strokeDasharray="4 4"
              strokeOpacity={0.65}
            />
            <Tooltip
              formatter={(value: number) => [`${value.toFixed(1)}%`, "Compliance"]}
              labelFormatter={(lab, payload) => {
                const p = payload?.[0]?.payload as
                  | { y: number; n: number; a: number }
                  | undefined;
                if (!p) return String(lab);
                return `${lab} · Yes ${p.y} / No ${p.n} / NA ${p.a}`;
              }}
              contentStyle={{
                fontSize: "11px",
                fontWeight: 600,
                borderRadius: "8px",
                border: "1px solid #E6D9D6",
                padding: "6px 10px",
                boxShadow: "0 4px 14px rgba(0,0,0,0.08)",
              }}
            />
            <Bar dataKey="compliance" radius={6} barSize={20} fillOpacity={0.88}>
              {data.map((entry, idx) => (
                <Cell
                  key={`cell-${idx}`}
                  fill={complianceColor(entry.compliance)}
                />
              ))}
              <LabelList
                dataKey="compliance"
                position="top"
                formatter={(v: number) => (v !== null ? `${Math.round(v)}%` : "")}
                style={{ fontSize: 9.5, fontWeight: 700, fill: "#334155" }}
              />
            </Bar>
            <Line
              type="monotone"
              dataKey="compliance"
              stroke="#1A2744"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              dot={{ r: 3, fill: "#FFFFFF", stroke: "#1A2744", strokeWidth: 2 }}
              activeDot={{ r: 4.5, fill: "#8D1C36", stroke: "#FFFFFF", strokeWidth: 1.5 }}
              connectNulls={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[10.5px] text-[#6F6A69]">
        <span className="inline-flex items-center gap-1">
          <i
            className="inline-block h-2.5 w-2.5 rounded-sm"
            style={{ backgroundColor: RFI_COLORS.y }}
          />
          ≥90% Compliant
        </span>
        <span className="inline-flex items-center gap-1">
          <i
            className="inline-block h-2.5 w-2.5 rounded-sm"
            style={{ backgroundColor: RFI_COLORS.am }}
          />
          80–89% Attention
        </span>
        <span className="inline-flex items-center gap-1">
          <i
            className="inline-block h-2.5 w-2.5 rounded-sm"
            style={{ backgroundColor: RFI_COLORS.n }}
          />
          &lt;80% Critical
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="inline-block h-0.5 w-3 rounded-full bg-[#1A2744]" />
          Trend
        </span>
      </div>
    </div>
  );
}

function ComplianceGauge({ value }: { value: number | null }) {
  if (value === null) {
    return <div className="py-6 text-center text-xs text-[#6F6A69]">N/A</div>;
  }
  const a = Math.PI * (1 - value / 100);
  const endX = (100 + 80 * Math.cos(a)).toFixed(1);
  const endY = (100 - 80 * Math.sin(a)).toFixed(1);

  return (
    <svg viewBox="0 0 200 120" className="mx-auto w-full max-w-[300px]">
      <path
        d="M20,100 A80,80 0 0 1 180,100"
        fill="none"
        stroke="#DDE3EE"
        strokeWidth={16}
        strokeLinecap="round"
      />
      <path
        d={`M20,100 A80,80 0 0 1 ${endX},${endY}`}
        fill="none"
        stroke={complianceColor(value)}
        strokeWidth={16}
        strokeLinecap="round"
      />
      <text
        x={100}
        y={92}
        textAnchor="middle"
        className="fill-[#1A2744] text-[24px] font-extrabold"
      >
        {value.toFixed(1)}%
      </text>
    </svg>
  );
}

function MultiLineChart({
  labels,
  series,
  maxOverride,
}: {
  labels: string[];
  series: {
    name: string;
    color: string;
    data: (number | null)[];
    dash?: boolean;
  }[];
  maxOverride?: number;
}) {
  if (!labels.length) {
    return (
      <div className="py-6 text-center text-xs text-[#6F6A69]">
        No data for the selected filters.
      </div>
    );
  }

  const W = 560;
  const H = 190;
  const pl = 34;
  const pb = 22;
  const allVals = series.flatMap((s) =>
    s.data.filter((v): v is number => v !== null)
  );
  const mx = maxOverride ?? Math.max(1, ...allVals);
  const xs = (i: number) =>
    pl + (labels.length > 1 ? (i * (W - pl - 8)) / (labels.length - 1) : (W - pl) / 2);
  const ys = (v: number) => H - pb - (v / mx) * (H - pb - 8);
  const step = Math.ceil(labels.length / 8);

  return (
    <>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
        {[0, 1, 2, 3, 4].map((i) => {
          const v = (mx * i) / 4;
          return (
            <g key={i}>
              <line
                x1={pl}
                x2={W - 8}
                y1={ys(v)}
                y2={ys(v)}
                stroke="#DDE3EE"
              />
              <text
                x={pl - 4}
                y={ys(v) + 3}
                textAnchor="end"
                className="fill-[#5D6B85] text-[10px]"
              >
                {Math.round(v)}
              </text>
            </g>
          );
        })}
        {labels.map((l, i) =>
          i % step === 0 ? (
            <text
              key={l + i}
              x={xs(i)}
              y={H - 6}
              textAnchor="middle"
              className="fill-[#5D6B85] text-[10px]"
            >
              {l}
            </text>
          ) : null
        )}
        {series.map((s) => {
          let d = "";
          let pen = false;
          s.data.forEach((v, i) => {
            if (v === null) {
              pen = false;
              return;
            }
            d += `${pen ? "L" : "M"}${xs(i).toFixed(1)},${ys(v).toFixed(1)}`;
            pen = true;
          });
          return (
            <g key={s.name}>
              {d && (
                <path
                  d={d}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray={s.dash ? "5 4" : undefined}
                />
              )}
              {labels.length < 40 &&
                s.data.map((v, i) =>
                  v !== null ? (
                    <circle
                      key={i}
                      cx={xs(i)}
                      cy={ys(v)}
                      r={2.6}
                      fill={s.color}
                    >
                      <title>{`${s.name} ${labels[i]}: ${v % 1 ? v.toFixed(1) : v}`}</title>
                    </circle>
                  ) : null
                )}
            </g>
          );
        })}
      </svg>
      <div className="mt-1 flex flex-wrap gap-3 text-xs text-[#6F6A69]">
        {series.map((s) => (
          <span key={s.name} className="inline-flex items-center gap-1">
            <i
              className="inline-block h-2.5 w-2.5 rounded-[3px]"
              style={{ backgroundColor: s.color }}
            />
            {s.name}
          </span>
        ))}
      </div>
    </>
  );
}

function ComplianceBadge({
  value,
  compact = false,
}: {
  value: number | null;
  compact?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-block whitespace-nowrap rounded-full font-bold text-white",
        compact ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-0.5 text-xs"
      )}
      style={{ backgroundColor: complianceColor(value) }}
    >
      {fmtPct(value)}
    </span>
  );
}

function RiskBadge({ noCount }: { noCount: number }) {
  const label = classifyRisk(noCount);
  return (
    <span
      className="inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold text-white"
      style={{ backgroundColor: RISK_COLORS[label] }}
    >
      {label}
    </span>
  );
}

function StatusBadge({ status }: { status: string }) {
  const bg =
    status === "Approved" || status === "Completed"
      ? RFI_COLORS.y
      : status === "Pending"
        ? RFI_COLORS.am
        : RFI_COLORS.n;
  return (
    <span
      className="inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold text-white"
      style={{ backgroundColor: bg }}
    >
      {status}
    </span>
  );
}

function SortableTh({
  label,
  active,
  dir,
  onClick,
  className,
}: {
  label: string;
  active: boolean;
  dir: SortDir;
  onClick: () => void;
  className?: string;
}) {
  return (
    <th
      onClick={onClick}
      className={cn(
        "cursor-pointer whitespace-nowrap border-b-2 border-[#8D1C36] px-2 py-2.5 select-none hover:bg-[#F7E4DC]",
        className
      )}
    >
      {label}
      <span className={cn("ml-1 text-[10px]", !active && "opacity-35")}>
        {active ? (dir === "asc" ? "▲" : "▼") : "⇅"}
      </span>
    </th>
  );
}

function FieldCountButton({
  value,
  onClick,
  className,
}: {
  value: number;
  onClick: () => void;
  className?: string;
}) {
  if (value === 0) {
    return <span className={cn("opacity-60", className)}>0</span>;
  }
  return (
    <button
      type="button"
      onClick={onClick}
      title="View details"
      className={cn(
        "cursor-pointer font-semibold text-[#1A4FD0] underline decoration-[#1A4FD0]/40 underline-offset-2 transition hover:opacity-80",
        className
      )}
    >
      {value.toLocaleString()}
    </button>
  );
}

/* ==================== Drill-down Modals ==================== */

function RfiDrilldownModal({
  modal,
  queryResult,
  bypassEvents,
  onClose,
  onOpenRfi,
}: {
  modal: ModalState;
  queryResult: RfiQueryResult;
  bypassEvents: { r: RfiRecord; ci: number; qCount: number; sno: number }[];
  onClose: () => void;
  onOpenRfi: (rfiId: number) => void;
}) {
  if (!modal) return null;

  return (
    <Dialog open={Boolean(modal)} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] w-[95vw] max-w-[1050px] overflow-y-auto bg-[#FDF6F4] p-5 sm:max-w-[1050px]">
        {modal.type === "rfi" && <RfiDetailModalBody rfiId={modal.rfiId} />}
        {modal.type === "contractor" && (
          <ContractorProfileModalBody
            contractorId={modal.contractorId}
            onOpenRfi={onOpenRfi}
          />
        )}
        {modal.type === "contractorField" && (
          <ContractorFieldWizardModalBody
            key={`${modal.contractorId}-${modal.field}`}
            contractorId={modal.contractorId}
            field={modal.field}
            queryResult={queryResult}
            bypassEvents={bypassEvents}
            onOpenRfi={onOpenRfi}
          />
        )}
        {modal.type === "questionNo" && (
          <QuestionNoModalBody
            questionId={modal.questionId}
            rows={queryResult.rows}
            onOpenRfi={onOpenRfi}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function RfiDetailCards({ r }: { r: RfiRecord }) {
  const a = aggregateRows(r.rows);
  return (
    <div className="grid grid-cols-12 gap-4 pt-2">
      <div className="col-span-12 rounded-[14px] border border-[#F1E6E3] bg-white p-4">
        <h4 className="mb-3 border-b border-dashed border-[#E6D9D6] pb-1.5 text-sm font-bold">
          RFI information
        </h4>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs sm:grid-cols-3">
          <InfoPair label="Submitted" value={r.date} />
          <InfoPair label="Project" value={`${r.p.n} (${r.p.id})`} />
          <InfoPair label="Work" value={r.w} />
          <InfoPair label="Contractor" value={r.c.n} />
          <InfoPair label="PMC" value={r.m.n} />
          <InfoPair
            label="Coordinates (sample)"
            value={`${r.lat.toFixed(4)}, ${r.lon.toFixed(4)}`}
          />
          <div>
            <dt className="text-[11px] font-bold text-[#6F6A69]">
              RFI status
            </dt>
            <dd className="mt-0.5">
              <StatusBadge status={r.st} />
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-bold text-[#6F6A69]">Overall</dt>
            <dd className="mt-0.5 flex gap-1.5">
              <ComplianceBadge value={a.c} />
              <RiskBadge noCount={a.n} />
            </dd>
          </div>
        </dl>
      </div>

      {r.cl.map((ci) => {
        const x = aggregateRows(r.rows.filter((z) => z.ci === ci));
        return (
          <div
            key={ci}
            className="col-span-12 rounded-[14px] border border-[#F1E6E3] bg-white p-3.5 sm:col-span-4"
          >
            <h4 className="text-xs font-bold text-[#1A1A1A]">
              {CHECKLISTS[ci].title}
            </h4>
            <p className="text-[11px] text-[#6F6A69]">{x.t} questions</p>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
              <span className="font-bold text-[#2e9e6b]">Yes {x.y}</span>
              <span className="font-bold text-[#d64545]">No {x.n}</span>
              <span className="font-bold text-[#9aa3b2]">N/A {x.a}</span>
              <ComplianceBadge value={x.c} compact />
            </div>
          </div>
        );
      })}

      {r.cl.map((ci) => (
        <div
          key={`resp-${ci}`}
          className="col-span-12 rounded-[14px] border border-[#F1E6E3] bg-white p-4"
        >
          <h4 className="mb-2 border-b border-dashed border-[#E6D9D6] pb-1.5 text-sm font-bold">
            {CHECKLISTS[ci].title} — responses
          </h4>
          {r.rows
            .filter((z) => z.ci === ci)
            .map((z) => (
              <div
                key={z.q.id}
                className="border-b border-[#ECE3E1] py-2 text-xs last:border-b-0"
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  <b>
                    {z.q.j}. {z.q.t}
                  </b>
                  <span
                    className="rounded-full px-2 py-0.5 text-[11px] font-bold text-white"
                    style={{
                      backgroundColor:
                        z.a === "Yes"
                          ? RFI_COLORS.y
                          : z.a === "No"
                            ? RFI_COLORS.n
                            : RFI_COLORS.na,
                    }}
                  >
                    {z.a}
                  </span>
                  {z.q.crit && (
                    <span className="font-bold text-[#d64545]">critical</span>
                  )}
                </div>
                <p className="mt-0.5 text-[11px] text-[#6F6A69]">{z.q.d}</p>
                {r.rem[z.q.id] && (
                  <p className="mt-0.5 text-[11px] text-[#8D1C36]">
                    <b>Contractor remarks:</b> {r.rem[z.q.id]}
                  </p>
                )}
              </div>
            ))}
        </div>
      ))}

      <div className="col-span-12 rounded-[14px] border border-[#F1E6E3] bg-white p-4">
        <h4 className="mb-3 border-b border-dashed border-[#E6D9D6] pb-1.5 text-sm font-bold">
          PMC inspection
        </h4>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs sm:grid-cols-3">
          <InfoPair label="Assigned PMC" value={r.m.n} />
          <InfoPair label="Inspection date" value={r.i.d || "Pending"} />
          <div>
            <dt className="text-[11px] font-bold text-[#6F6A69]">Status</dt>
            <dd className="mt-0.5">
              <StatusBadge status={r.i.s} />
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-bold text-[#6F6A69]">Decision</dt>
            <dd className="mt-0.5">
              {r.i.s === "Pending" ? "—" : <StatusBadge status={r.st} />}
            </dd>
          </div>
          <InfoPair
            label="Turnaround"
            value={r.i.tat === null ? "N/A" : `${r.i.tat} days`}
          />
          <InfoPair label="PMC remarks" value={r.i.rm || "—"} />
        </dl>
      </div>
    </div>
  );
}

function RfiDetailModalBody({ rfiId }: { rfiId: number }) {
  const r = RFI_RECORDS[rfiId - 1];
  if (!r) return null;

  return (
    <>
      <DialogHeader className="border-b border-[#E6D9D6] pb-3 text-left">
        <DialogTitle className="text-lg font-bold text-[#8D1C36]">
          {r.no}
        </DialogTitle>
        <DialogDescription className="text-xs text-[#6F6A69]">
          {r.p.n} · {r.c.n} · {r.m.n}
        </DialogDescription>
      </DialogHeader>

      <RfiDetailCards r={r} />
    </>
  );
}

const CONTRACTOR_FIELD_LABELS: Record<ContractorFieldKind, string> = {
  rfis: "RFIs",
  projects: "Projects",
  checklists: "Checklist Submissions",
  yes: "Yes Responses",
  no: "No Responses",
  na: "N/A Responses",
  rfisWithNo: "RFIs with No",
  pending: "Pending Inspection RFIs",
  bypasses: "All-N/A Bypassed Checklists",
  flaggedRfis: "Flagged RFIs (All-N/A Bypass)",
};

function ContractorFieldWizardModalBody({
  contractorId,
  field,
  queryResult,
  bypassEvents,
  onOpenRfi,
}: {
  contractorId: string;
  field: ContractorFieldKind;
  queryResult: RfiQueryResult;
  bypassEvents: { r: RfiRecord; ci: number; qCount: number; sno: number }[];
  onOpenRfi: (rfiId: number) => void;
}) {
  const [step, setStep] = useState<1 | 2>(1);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortState<string>>({
    key: null,
    dir: "asc",
  });

  const contractor = RFI_CONTRACTORS.find((x) => x.id === contractorId);
  const cRows = useMemo(
    () => queryResult.rows.filter((row) => row.r.c.id === contractorId),
    [queryResult.rows, contractorId]
  );

  // Build field-specific rows matching the exact clicked metric
  const rfiList = useMemo(() => {
    if (field === "flaggedRfis") {
      const seen = new Map<number, RfiRecord>();
      for (const ev of bypassEvents) {
        if (ev.r.c.id === contractorId && !seen.has(ev.r.id)) {
          seen.set(ev.r.id, ev.r);
        }
      }
      return Array.from(seen.values());
    }
    const source =
      field === "rfisWithNo" ? cRows.filter((x) => x.a === "No") : cRows;
    const seen = new Map<number, RfiRecord>();
    for (const row of source) {
      if (field === "pending" && row.r.i.s !== "Pending") continue;
      if (!seen.has(row.r.id)) seen.set(row.r.id, row.r);
    }
    return Array.from(seen.values());
  }, [field, cRows, bypassEvents, contractorId]);

  const projectRows = useMemo(() => {
    if (field !== "projects") return [];
    const byProj = new Map<string, { p: RfiProject; rows: RfiResponseRow[] }>();
    for (const row of cRows) {
      let g = byProj.get(row.r.p.id);
      if (!g) {
        g = { p: row.r.p, rows: [] };
        byProj.set(row.r.p.id, g);
      }
      g.rows.push(row);
    }
    return Array.from(byProj.values()).map((g, idx) => {
      const rfiSet = new Set(g.rows.map((x) => x.r));
      const agg = aggregateRows(g.rows);
      return {
        sno: idx + 1,
        p: g.p,
        rfis: Array.from(rfiSet).sort((a, b) => b.date.localeCompare(a.date)),
        rfiCount: rfiSet.size,
        checklists: uniqueCount(g.rows, (x) => `${x.r.id}|${x.ci}`),
        agg,
        pending: [...rfiSet].filter((r) => r.i.s === "Pending").length,
      };
    });
  }, [field, cRows]);

  const checklistRows = useMemo(() => {
    if (field === "bypasses") {
      return bypassEvents
        .filter((ev) => ev.r.c.id === contractorId)
        .map((ev, idx) => {
          const rows = ev.r.rows.filter((x) => x.ci === ev.ci);
          return {
            sno: idx + 1,
            r: ev.r,
            ci: ev.ci,
            agg: aggregateRows(rows),
          };
        });
    }
    if (field !== "checklists") return [];
    const map = new Map<string, { r: RfiRecord; ci: number; rows: RfiResponseRow[] }>();
    for (const row of cRows) {
      const k = `${row.r.id}|${row.ci}`;
      let entry = map.get(k);
      if (!entry) {
        entry = { r: row.r, ci: row.ci, rows: [] };
        map.set(k, entry);
      }
      entry.rows.push(row);
    }
    return Array.from(map.values())
      .sort((a, b) => b.r.date.localeCompare(a.r.date))
      .map((entry, idx) => ({
        sno: idx + 1,
        r: entry.r,
        ci: entry.ci,
        agg: aggregateRows(entry.rows),
      }));
  }, [field, cRows, bypassEvents, contractorId]);

  const responseRows = useMemo(() => {
    if (field !== "yes" && field !== "no" && field !== "na") return [];
    const target = field === "yes" ? "Yes" : field === "no" ? "No" : "N/A";
    return cRows
      .filter((x) => x.a === target)
      .sort((a, b) => b.r.date.localeCompare(a.r.date))
      .map((row, idx) => ({ sno: idx + 1, row }));
  }, [field, cRows]);

  const q = search.trim().toLowerCase();

  const sortedRfiRows = useMemo(() => {
    const items = rfiList
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((r, idx) => {
        const b = queryResult.by.get(r) || { y: 0, n: 0, a: 0 };
        const comp = b.y + b.n ? (b.y / (b.y + b.n)) * 100 : null;
        return {
          sno: idx + 1,
          r,
          y: b.y,
          n: b.n,
          a: b.a,
          comp,
          checklists: r.cl.map((i) => SHORT_NAMES[i]).join(", "),
        };
      })
      .filter(
        (x) =>
          !q ||
          `${x.r.no} ${x.r.p.n} ${x.r.m.n} ${x.checklists} ${x.r.st}`
            .toLowerCase()
            .includes(q)
      );
    return sortRows(items, sort, {
      sno: (x) => x.sno,
      rfi: (x) => x.r.no,
      date: (x) => x.r.date,
      project: (x) => x.r.p.n,
      pmc: (x) => x.r.m.n,
      checklists: (x) => x.checklists,
      yes: (x) => x.y,
      no: (x) => x.n,
      na: (x) => x.a,
      comp: (x) => x.comp,
      status: (x) => x.r.st,
    });
  }, [rfiList, queryResult.by, q, sort]);

  const sortedProjectRows = useMemo(() => {
    const items = projectRows.filter(
      (x) => !q || x.p.n.toLowerCase().includes(q)
    );
    return sortRows(items, sort, {
      sno: (x) => x.sno,
      project: (x) => x.p.n,
      rfis: (x) => x.rfiCount,
      checklists: (x) => x.checklists,
      yes: (x) => x.agg.y,
      no: (x) => x.agg.n,
      na: (x) => x.agg.a,
      comp: (x) => x.agg.c,
      pending: (x) => x.pending,
    });
  }, [projectRows, q, sort]);

  const sortedChecklistRows = useMemo(() => {
    const items = checklistRows.filter(
      (x) =>
        !q ||
        `${x.r.no} ${x.r.p.n} ${SHORT_NAMES[x.ci]} ${x.r.st}`
          .toLowerCase()
          .includes(q)
    );
    return sortRows(items, sort, {
      sno: (x) => x.sno,
      rfi: (x) => x.r.no,
      date: (x) => x.r.date,
      project: (x) => x.r.p.n,
      checklist: (x) => SHORT_NAMES[x.ci],
      qs: (x) => x.agg.t,
      yes: (x) => x.agg.y,
      no: (x) => x.agg.n,
      na: (x) => x.agg.a,
      comp: (x) => x.agg.c,
      status: (x) => x.r.st,
    });
  }, [checklistRows, q, sort]);

  const sortedResponseRows = useMemo(() => {
    const items = responseRows.filter(
      (x) =>
        !q ||
        `${x.row.r.no} ${x.row.r.p.n} ${SHORT_NAMES[x.row.ci]} ${x.row.q.t} ${x.row.r.rem[x.row.q.id] || ""}`
          .toLowerCase()
          .includes(q)
    );
    return sortRows(items, sort, {
      sno: (x) => x.sno,
      rfi: (x) => x.row.r.no,
      date: (x) => x.row.r.date,
      project: (x) => x.row.r.p.n,
      checklist: (x) => SHORT_NAMES[x.row.ci],
      req: (x) => x.row.q.t,
      pmc: (x) => x.row.r.m.n,
      remarks: (x) => x.row.r.rem[x.row.q.id] || "",
    });
  }, [responseRows, q, sort]);

  if (!contractor) return null;

  const isRfiMode =
    field === "rfis" ||
    field === "rfisWithNo" ||
    field === "pending" ||
    field === "flaggedRfis";
  const isProjectMode = field === "projects";
  const isChecklistMode = field === "checklists" || field === "bypasses";
  const isResponseMode = field === "yes" || field === "no" || field === "na";

  const activeLength = isRfiMode
    ? sortedRfiRows.length
    : isProjectMode
      ? sortedProjectRows.length
      : isChecklistMode
        ? sortedChecklistRows.length
        : sortedResponseRows.length;

  const safeIdx = Math.min(selectedIdx, Math.max(0, activeLength - 1));
  const selectedRfi: RfiRecord | null = isRfiMode
    ? sortedRfiRows[safeIdx]?.r ?? null
    : isChecklistMode
      ? sortedChecklistRows[safeIdx]?.r ?? null
      : isResponseMode
        ? sortedResponseRows[safeIdx]?.row.r ?? null
        : null;
  const selectedProject = isProjectMode
    ? sortedProjectRows[safeIdx] ?? null
    : null;

  function inspectRow(idx: number) {
    setSelectedIdx(idx);
    setStep(2);
  }

  function exportCsv() {
    if (isRfiMode) {
      downloadCsv(
        [
          ["S.No", "RFI", "Date", "Project", "PMC", "Checklists", "Yes", "No", "N/A", "Compliance", "Status"],
          ...sortedRfiRows.map((x) => [
            x.sno,
            x.r.no,
            x.r.date,
            x.r.p.n,
            x.r.m.n,
            x.checklists,
            x.y,
            x.n,
            x.a,
            fmtPct(x.comp),
            x.r.st,
          ]),
        ],
        `${contractor!.n}-${field}.csv`
      );
    } else if (isProjectMode) {
      downloadCsv(
        [
          ["S.No", "Project", "RFIs", "Checklists", "Yes", "No", "N/A", "Compliance", "Pending"],
          ...sortedProjectRows.map((x) => [
            x.sno,
            x.p.n,
            x.rfiCount,
            x.checklists,
            x.agg.y,
            x.agg.n,
            x.agg.a,
            fmtPct(x.agg.c),
            x.pending,
          ]),
        ],
        `${contractor!.n}-projects.csv`
      );
    } else if (isChecklistMode) {
      downloadCsv(
        [
          ["S.No", "RFI", "Date", "Project", "Checklist", "Qs", "Yes", "No", "N/A", "Compliance", "Status"],
          ...sortedChecklistRows.map((x) => [
            x.sno,
            x.r.no,
            x.r.date,
            x.r.p.n,
            SHORT_NAMES[x.ci],
            x.agg.t,
            x.agg.y,
            x.agg.n,
            x.agg.a,
            fmtPct(x.agg.c),
            x.r.st,
          ]),
        ],
        `${contractor!.n}-${field}.csv`
      );
    } else {
      downloadCsv(
        [
          ["S.No", "RFI", "Date", "Project", "Checklist", "Requirement", "PMC", "Remarks"],
          ...sortedResponseRows.map((x) => [
            x.sno,
            x.row.r.no,
            x.row.r.date,
            x.row.r.p.n,
            SHORT_NAMES[x.row.ci],
            x.row.q.t,
            x.row.r.m.n,
            x.row.r.rem[x.row.q.id] || "",
          ]),
        ],
        `${contractor!.n}-${field}-responses.csv`
      );
    }
  }

  return (
    <>
      <DialogHeader className="border-b border-[#E6D9D6] pb-3 text-left">
        <DialogTitle className="text-lg font-bold text-[#8D1C36]">
          {contractor.n} — {CONTRACTOR_FIELD_LABELS[field]}
        </DialogTitle>
        <DialogDescription className="text-xs text-[#6F6A69]">
          Drill-down wizard for {contractor.n} ({contractor.id}) · {activeLength} matching{" "}
          {activeLength === 1 ? "record" : "records"}
        </DialogDescription>

        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setStep(1)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition",
              step === 1
                ? "border-[#8D1C36] bg-[#8D1C36] text-white shadow-sm"
                : "border-[#E6D9D6] bg-white text-[#444] hover:bg-[#FBE9EE]"
            )}
          >
            <span
              className={cn(
                "grid h-4 w-4 place-items-center rounded-full text-[10px] font-bold",
                step === 1
                  ? "bg-white text-[#8D1C36]"
                  : "bg-[#FDF1EC] text-[#8D1C36]"
              )}
            >
              1
            </span>
            <ListChecks className="h-3.5 w-3.5" />
            <span>Records ({activeLength})</span>
          </button>

          <ChevronRight className="h-3.5 w-3.5 text-[#9aa3b2]" />

          <button
            type="button"
            disabled={activeLength === 0}
            onClick={() => activeLength > 0 && setStep(2)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50",
              step === 2
                ? "border-[#8D1C36] bg-[#8D1C36] text-white shadow-sm"
                : "border-[#E6D9D6] bg-white text-[#444] hover:bg-[#FBE9EE]"
            )}
          >
            <span
              className={cn(
                "grid h-4 w-4 place-items-center rounded-full text-[10px] font-bold",
                step === 2
                  ? "bg-white text-[#8D1C36]"
                  : "bg-[#FDF1EC] text-[#8D1C36]"
              )}
            >
              2
            </span>
            <FileText className="h-3.5 w-3.5" />
            <span>{isProjectMode ? "Project RFIs" : "RFI Details"}</span>
          </button>
        </div>
      </DialogHeader>

      {step === 1 ? (
        <div className="rounded-[14px] border border-[#F1E6E3] bg-white p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6F6A69]" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setSelectedIdx(0);
                }}
                placeholder="Search RFI, project, checklist..."
                className="h-8 w-full rounded-lg border border-[#E2D6D3] bg-white pl-8 pr-2.5 text-xs text-[#222] outline-none focus:border-[#8D1C36]"
              />
            </div>

            <button
              type="button"
              disabled={activeLength === 0}
              onClick={exportCsv}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#8D1C36] px-3 text-xs font-semibold text-white transition hover:bg-[#74152B] disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
          </div>

          <div className="max-h-[440px] overflow-auto">
            {isRfiMode && (
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="sticky top-0 bg-[#FDF1EC] text-left text-[10px] font-bold uppercase text-[#8A1C2B]">
                    {(
                      [
                        ["sno", "S.No"],
                        ["rfi", "RFI"],
                        ["date", "Date"],
                        ["project", "Project"],
                        ["pmc", "PMC"],
                        ["checklists", "Checklists"],
                        ["yes", "Yes"],
                        ["no", "No"],
                        ["na", "N/A"],
                        ["comp", "Compliance"],
                        ["status", "Status"],
                      ] as const
                    ).map(([k, label]) => (
                      <SortableTh
                        key={k}
                        label={label}
                        active={sort.key === k}
                        dir={sort.dir}
                        onClick={() => setSort((s) => toggleSortState(s, k))}
                        className="px-2 py-2"
                      />
                    ))}
                    <th className="border-b-2 border-[#8D1C36] px-2 py-2">
                      Details
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sortedRfiRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={12}
                        className="py-8 text-center text-xs text-[#6F6A69]"
                      >
                        No matching RFIs.
                      </td>
                    </tr>
                  ) : (
                    sortedRfiRows.map((x, idx) => (
                      <tr
                        key={x.r.id}
                        onClick={() => inspectRow(idx)}
                        className="cursor-pointer border-b border-[#EEEAE9] hover:bg-[#FDF6F4]"
                      >
                        <td className="px-2 py-2 font-semibold text-[#6F6A69]">
                          {x.sno}
                        </td>
                        <td className="px-2 py-2 font-semibold text-[#1A4FD0] underline whitespace-nowrap">
                          {x.r.no}
                        </td>
                        <td className="px-2 py-2 whitespace-nowrap">
                          {x.r.date}
                        </td>
                        <td className="px-2 py-2">{x.r.p.n}</td>
                        <td className="px-2 py-2 whitespace-nowrap">
                          {x.r.m.n}
                        </td>
                        <td className="px-2 py-2">{x.checklists}</td>
                        <td className="px-2 py-2 font-bold text-[#2e9e6b]">
                          {x.y}
                        </td>
                        <td className="px-2 py-2 font-bold text-[#d64545]">
                          {x.n}
                        </td>
                        <td className="px-2 py-2 font-bold text-[#9aa3b2]">
                          {x.a}
                        </td>
                        <td className="px-2 py-2">
                          <ComplianceBadge value={x.comp} compact />
                        </td>
                        <td className="px-2 py-2">
                          <StatusBadge status={x.r.st} />
                        </td>
                        <td className="px-2 py-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              inspectRow(idx);
                            }}
                            className="inline-flex items-center gap-1 rounded-md border border-[#E6D9D6] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#8D1C36] hover:bg-[#FBE9EE]"
                          >
                            <Eye className="h-3 w-3" />
                            View
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}

            {isProjectMode && (
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="sticky top-0 bg-[#FDF1EC] text-left text-[10px] font-bold uppercase text-[#8A1C2B]">
                    {(
                      [
                        ["sno", "S.No"],
                        ["project", "Project"],
                        ["rfis", "RFIs"],
                        ["checklists", "Checklists"],
                        ["yes", "Yes"],
                        ["no", "No"],
                        ["na", "N/A"],
                        ["comp", "Compliance"],
                        ["pending", "Pending"],
                      ] as const
                    ).map(([k, label]) => (
                      <SortableTh
                        key={k}
                        label={label}
                        active={sort.key === k}
                        dir={sort.dir}
                        onClick={() => setSort((s) => toggleSortState(s, k))}
                        className="px-2 py-2"
                      />
                    ))}
                    <th className="border-b-2 border-[#8D1C36] px-2 py-2">
                      Details
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sortedProjectRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={10}
                        className="py-8 text-center text-xs text-[#6F6A69]"
                      >
                        No matching projects.
                      </td>
                    </tr>
                  ) : (
                    sortedProjectRows.map((x, idx) => (
                      <tr
                        key={x.p.id}
                        onClick={() => inspectRow(idx)}
                        className="cursor-pointer border-b border-[#EEEAE9] hover:bg-[#FDF6F4]"
                      >
                        <td className="px-2 py-2 font-semibold text-[#6F6A69]">
                          {x.sno}
                        </td>
                        <td className="px-2 py-2 font-semibold text-[#1A4FD0] underline">
                          {x.p.n}
                        </td>
                        <td className="px-2 py-2 font-semibold">
                          {x.rfiCount}
                        </td>
                        <td className="px-2 py-2">{x.checklists}</td>
                        <td className="px-2 py-2 font-bold text-[#2e9e6b]">
                          {x.agg.y}
                        </td>
                        <td className="px-2 py-2 font-bold text-[#d64545]">
                          {x.agg.n}
                        </td>
                        <td className="px-2 py-2 font-bold text-[#9aa3b2]">
                          {x.agg.a}
                        </td>
                        <td className="px-2 py-2">
                          <ComplianceBadge value={x.agg.c} compact />
                        </td>
                        <td className="px-2 py-2">{x.pending}</td>
                        <td className="px-2 py-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              inspectRow(idx);
                            }}
                            className="inline-flex items-center gap-1 rounded-md border border-[#E6D9D6] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#8D1C36] hover:bg-[#FBE9EE]"
                          >
                            <Eye className="h-3 w-3" />
                            View
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}

            {isChecklistMode && (
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="sticky top-0 bg-[#FDF1EC] text-left text-[10px] font-bold uppercase text-[#8A1C2B]">
                    {(
                      [
                        ["sno", "S.No"],
                        ["rfi", "RFI"],
                        ["date", "Date"],
                        ["project", "Project"],
                        ["checklist", "Checklist"],
                        ["qs", "Qs"],
                        ["yes", "Yes"],
                        ["no", "No"],
                        ["na", "N/A"],
                        ["comp", "Compliance"],
                        ["status", "Status"],
                      ] as const
                    ).map(([k, label]) => (
                      <SortableTh
                        key={k}
                        label={label}
                        active={sort.key === k}
                        dir={sort.dir}
                        onClick={() => setSort((s) => toggleSortState(s, k))}
                        className="px-2 py-2"
                      />
                    ))}
                    <th className="border-b-2 border-[#8D1C36] px-2 py-2">
                      Details
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sortedChecklistRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={12}
                        className="py-8 text-center text-xs text-[#6F6A69]"
                      >
                        No matching checklist submissions.
                      </td>
                    </tr>
                  ) : (
                    sortedChecklistRows.map((x, idx) => (
                      <tr
                        key={`${x.r.id}-${x.ci}`}
                        onClick={() => inspectRow(idx)}
                        className="cursor-pointer border-b border-[#EEEAE9] hover:bg-[#FDF6F4]"
                      >
                        <td className="px-2 py-2 font-semibold text-[#6F6A69]">
                          {x.sno}
                        </td>
                        <td className="px-2 py-2 font-semibold text-[#1A4FD0] underline whitespace-nowrap">
                          {x.r.no}
                        </td>
                        <td className="px-2 py-2 whitespace-nowrap">
                          {x.r.date}
                        </td>
                        <td className="px-2 py-2">{x.r.p.n}</td>
                        <td className="px-2 py-2 font-medium text-[#8D1C36]">
                          {SHORT_NAMES[x.ci]}
                        </td>
                        <td className="px-2 py-2">{x.agg.t}</td>
                        <td className="px-2 py-2 font-bold text-[#2e9e6b]">
                          {x.agg.y}
                        </td>
                        <td className="px-2 py-2 font-bold text-[#d64545]">
                          {x.agg.n}
                        </td>
                        <td className="px-2 py-2 font-bold text-[#9aa3b2]">
                          {x.agg.a}
                        </td>
                        <td className="px-2 py-2">
                          <ComplianceBadge value={x.agg.c} compact />
                        </td>
                        <td className="px-2 py-2">
                          <StatusBadge status={x.r.st} />
                        </td>
                        <td className="px-2 py-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              inspectRow(idx);
                            }}
                            className="inline-flex items-center gap-1 rounded-md border border-[#E6D9D6] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#8D1C36] hover:bg-[#FBE9EE]"
                          >
                            <Eye className="h-3 w-3" />
                            View
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}

            {isResponseMode && (
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="sticky top-0 bg-[#FDF1EC] text-left text-[10px] font-bold uppercase text-[#8A1C2B]">
                    {(
                      [
                        ["sno", "S.No"],
                        ["rfi", "RFI"],
                        ["date", "Date"],
                        ["project", "Project"],
                        ["checklist", "Checklist"],
                        ["req", "Requirement"],
                        ["pmc", "PMC"],
                        ["remarks", "Remarks"],
                      ] as const
                    ).map(([k, label]) => (
                      <SortableTh
                        key={k}
                        label={label}
                        active={sort.key === k}
                        dir={sort.dir}
                        onClick={() => setSort((s) => toggleSortState(s, k))}
                        className="px-2 py-2"
                      />
                    ))}
                    <th className="border-b-2 border-[#8D1C36] px-2 py-2">
                      Details
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sortedResponseRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={9}
                        className="py-8 text-center text-xs text-[#6F6A69]"
                      >
                        No matching responses.
                      </td>
                    </tr>
                  ) : (
                    sortedResponseRows.map((x, idx) => (
                      <tr
                        key={`${x.row.r.id}-${x.row.q.id}`}
                        onClick={() => inspectRow(idx)}
                        className="cursor-pointer border-b border-[#EEEAE9] hover:bg-[#FDF6F4]"
                      >
                        <td className="px-2 py-2 font-semibold text-[#6F6A69]">
                          {x.sno}
                        </td>
                        <td className="px-2 py-2 font-semibold text-[#1A4FD0] underline whitespace-nowrap">
                          {x.row.r.no}
                        </td>
                        <td className="px-2 py-2 whitespace-nowrap">
                          {x.row.r.date}
                        </td>
                        <td className="px-2 py-2">{x.row.r.p.n}</td>
                        <td className="px-2 py-2 whitespace-nowrap">
                          {SHORT_NAMES[x.row.ci]}
                        </td>
                        <td className="px-2 py-2">{x.row.q.t}</td>
                        <td className="px-2 py-2 whitespace-nowrap">
                          {x.row.r.m.n}
                        </td>
                        <td className="px-2 py-2 text-[#6F6A69]">
                          {x.row.r.rem[x.row.q.id] || "—"}
                        </td>
                        <td className="px-2 py-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              inspectRow(idx);
                            }}
                            className="inline-flex items-center gap-1 rounded-md border border-[#E6D9D6] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#8D1C36] hover:bg-[#FBE9EE]"
                          >
                            <Eye className="h-3 w-3" />
                            View
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {isProjectMode && selectedProject ? (
            <div className="rounded-[14px] border border-[#F1E6E3] bg-white p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-[#E6D9D6] pb-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6F6A69]">
                    Project {safeIdx + 1} of {activeLength}
                  </p>
                  <h4 className="text-base font-bold text-[#8D1C36]">
                    {selectedProject.p.n} ({selectedProject.rfiCount} RFIs)
                  </h4>
                </div>
                <ComplianceBadge value={selectedProject.agg.c} />
              </div>
              <div className="max-h-[380px] overflow-auto">
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="sticky top-0 bg-[#FDF1EC] text-left text-[10px] font-bold uppercase text-[#8A1C2B]">
                      <th className="border-b-2 border-[#8D1C36] px-2 py-2">
                        RFI
                      </th>
                      <th className="border-b-2 border-[#8D1C36] px-2 py-2">
                        Date
                      </th>
                      <th className="border-b-2 border-[#8D1C36] px-2 py-2">
                        PMC
                      </th>
                      <th className="border-b-2 border-[#8D1C36] px-2 py-2">
                        Checklists
                      </th>
                      <th className="border-b-2 border-[#8D1C36] px-2 py-2">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedProject.rfis.map((r) => (
                      <tr key={r.id} className="border-b border-[#EEEAE9]">
                        <td className="px-2 py-2">
                          <button
                            type="button"
                            onClick={() => onOpenRfi(r.id)}
                            className="font-semibold text-[#1A4FD0] underline"
                          >
                            {r.no}
                          </button>
                        </td>
                        <td className="px-2 py-2 whitespace-nowrap">
                          {r.date}
                        </td>
                        <td className="px-2 py-2">{r.m.n}</td>
                        <td className="px-2 py-2">
                          {r.cl.map((i) => SHORT_NAMES[i]).join(", ")}
                        </td>
                        <td className="px-2 py-2">
                          <StatusBadge status={r.st} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : selectedRfi ? (
            <div>
              <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-[#6F6A69]">
                Record {safeIdx + 1} of {activeLength} · {selectedRfi.no}
              </p>
              <RfiDetailCards r={selectedRfi} />
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E6D9D6] pt-3">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E6D9D6] bg-white px-3 text-xs font-semibold text-[#333] hover:bg-[#FBE9EE]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Records
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safeIdx <= 0}
                onClick={() => setSelectedIdx(Math.max(0, safeIdx - 1))}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E6D9D6] bg-white px-3 text-xs font-semibold text-[#333] hover:bg-[#FBE9EE] disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Previous
              </button>
              <button
                type="button"
                disabled={safeIdx >= activeLength - 1}
                onClick={() =>
                  setSelectedIdx(Math.min(activeLength - 1, safeIdx + 1))
                }
                className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#8D1C36] px-3 text-xs font-semibold text-white hover:bg-[#74152B] disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function ContractorProfileModalBody({
  contractorId,
  onOpenRfi,
}: {
  contractorId: string;
  onOpenRfi: (rfiId: number) => void;
}) {
  const [clSort, setClSort] = useState<SortState<"title" | "rfis">>({
    key: null,
    dir: "asc",
  });
  const [qFailSort, setQFailSort] = useState<
    SortState<"req" | "checklist" | "no">
  >({ key: null, dir: "desc" });
  const [repeatSort, setRepeatSort] = useState<
    SortState<"project" | "req" | "times">
  >({ key: null, dir: "desc" });
  const [histSort, setHistSort] = useState<
    SortState<"no" | "date" | "project" | "noCount" | "status">
  >({ key: null, dir: "asc" });

  const c = RFI_CONTRACTORS.find((x) => x.id === contractorId);
  if (!c) return null;
  const rf = RFI_RECORDS.filter((r) => r.c.id === c.id);
  const rs = rf.flatMap((r) => r.rows);
  const a = aggregateRows(rs);
  const ms = [...new Set(rs.map((r) => r.r.date.slice(0, 7)))].sort();
  const checklistRows = sortRows(
    CHECKLISTS.map((cl, i) => ({
      title: cl.title,
      rfis: uniqueCount(
        rs.filter((r) => r.ci === i),
        (r) => r.r.id
      ),
    })),
    clSort,
    { title: (x) => x.title, rfis: (x) => x.rfis }
  );
  const qFails = sortRows(
    aggregateByQuestion(rs)
      .filter((x) => x.n > 0)
      .sort((x, y) => y.n - x.n)
      .slice(0, 8),
    qFailSort,
    {
      req: (x) => x.q.t,
      checklist: (x) => SHORT_NAMES[x.q.ci],
      no: (x) => x.n,
    }
  );
  const repeats = sortRows(
    findRepeatIssues(rs).slice(0, 6),
    repeatSort,
    {
      project: (x) => x.p.n,
      req: (x) => x.q.t,
      times: (x) => x.n,
    }
  );
  const historyRows = sortRows(
    [...rf]
      .sort((x, y) => (y.date < x.date ? -1 : 1))
      .slice(0, 15)
      .map((r) => ({ r, noCount: aggregateRows(r.rows).n })),
    histSort,
    {
      no: (x) => x.r.no,
      date: (x) => x.r.date,
      project: (x) => x.r.p.n,
      noCount: (x) => x.noCount,
      status: (x) => x.r.st,
    }
  );

  return (
    <>
      <DialogHeader className="border-b border-[#E6D9D6] pb-3 text-left">
        <DialogTitle className="text-lg font-bold text-[#8D1C36]">
          {c.n} ({c.id})
        </DialogTitle>
        <DialogDescription className="text-xs text-[#6F6A69]">
          All-time profile across all projects
        </DialogDescription>
      </DialogHeader>

      <div className="grid grid-cols-12 gap-4 pt-2">
        <div className="col-span-12 rounded-[14px] border border-[#F1E6E3] bg-white p-4">
          <dl className="grid grid-cols-2 gap-4 text-xs sm:grid-cols-4">
            <InfoPair
              label="Projects"
              value={[...new Set(rf.map((r) => r.p.n))].join(", ")}
            />
            <InfoPair
              label="PMCs"
              value={[...new Set(rf.map((r) => r.m.n))].join(", ")}
            />
            <InfoPair label="Total RFIs" value={String(rf.length)} />
            <div>
              <dt className="text-[11px] font-bold text-[#6F6A69]">
                Compliance
              </dt>
              <dd className="mt-0.5">
                <ComplianceBadge value={a.c} />
              </dd>
            </div>
          </dl>
        </div>

        <div className="col-span-12 rounded-[14px] border border-[#F1E6E3] bg-white p-4 sm:col-span-6">
          <h4 className="mb-2 border-b border-dashed border-[#E6D9D6] pb-1.5 text-sm font-bold">
            Checklist selection
          </h4>
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-[#FDF1EC] text-left text-[10px] font-bold uppercase text-[#8A1C2B]">
                <SortableTh
                  label="Checklist"
                  active={clSort.key === "title"}
                  dir={clSort.dir}
                  onClick={() => setClSort((s) => toggleSortState(s, "title"))}
                  className="px-2 py-2"
                />
                <SortableTh
                  label="RFIs"
                  active={clSort.key === "rfis"}
                  dir={clSort.dir}
                  onClick={() => setClSort((s) => toggleSortState(s, "rfis"))}
                  className="px-2 py-2"
                />
              </tr>
            </thead>
            <tbody>
              {checklistRows.map((cl) => (
                <tr key={cl.title} className="border-b border-[#EEEAE9]">
                  <td className="px-2 py-1.5">{cl.title}</td>
                  <td className="px-2 py-1.5">{cl.rfis}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="col-span-12 rounded-[14px] border border-[#F1E6E3] bg-white p-4 sm:col-span-6">
          <h4 className="mb-2 border-b border-dashed border-[#E6D9D6] pb-1.5 text-sm font-bold">
            Question-wise No responses
          </h4>
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-[#FDF1EC] text-left text-[10px] font-bold uppercase text-[#8A1C2B]">
                <SortableTh
                  label="Requirement"
                  active={qFailSort.key === "req"}
                  dir={qFailSort.dir}
                  onClick={() => setQFailSort((s) => toggleSortState(s, "req"))}
                  className="px-2 py-2"
                />
                <SortableTh
                  label="Checklist"
                  active={qFailSort.key === "checklist"}
                  dir={qFailSort.dir}
                  onClick={() =>
                    setQFailSort((s) => toggleSortState(s, "checklist"))
                  }
                  className="px-2 py-2"
                />
                <SortableTh
                  label="No"
                  active={qFailSort.key === "no"}
                  dir={qFailSort.dir}
                  onClick={() => setQFailSort((s) => toggleSortState(s, "no"))}
                  className="px-2 py-2"
                />
              </tr>
            </thead>
            <tbody>
              {qFails.map((x) => (
                <tr key={x.q.id} className="border-b border-[#EEEAE9]">
                  <td className="px-2 py-1.5">{x.q.t}</td>
                  <td className="px-2 py-1.5">{SHORT_NAMES[x.q.ci]}</td>
                  <td className="px-2 py-1.5 font-bold text-[#d64545]">
                    {x.n}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="col-span-12 rounded-[14px] border border-[#F1E6E3] bg-white p-4 sm:col-span-6">
          <h4 className="mb-2 border-b border-dashed border-[#E6D9D6] pb-1.5 text-sm font-bold">
            Repeated issues
          </h4>
          {repeats.length === 0 ? (
            <p className="py-4 text-center text-xs text-[#6F6A69]">None</p>
          ) : (
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-[#FDF1EC] text-left text-[10px] font-bold uppercase text-[#8A1C2B]">
                  <SortableTh
                    label="Project"
                    active={repeatSort.key === "project"}
                    dir={repeatSort.dir}
                    onClick={() =>
                      setRepeatSort((s) => toggleSortState(s, "project"))
                    }
                    className="px-2 py-2"
                  />
                  <SortableTh
                    label="Requirement"
                    active={repeatSort.key === "req"}
                    dir={repeatSort.dir}
                    onClick={() =>
                      setRepeatSort((s) => toggleSortState(s, "req"))
                    }
                    className="px-2 py-2"
                  />
                  <SortableTh
                    label="Times"
                    active={repeatSort.key === "times"}
                    dir={repeatSort.dir}
                    onClick={() =>
                      setRepeatSort((s) => toggleSortState(s, "times"))
                    }
                    className="px-2 py-2"
                  />
                </tr>
              </thead>
              <tbody>
                {repeats.map((x, idx) => (
                  <tr key={idx} className="border-b border-[#EEEAE9]">
                    <td className="px-2 py-1.5">{x.p.n}</td>
                    <td className="px-2 py-1.5">{x.q.t}</td>
                    <td className="px-2 py-1.5 font-bold text-[#d64545]">
                      {x.n}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="col-span-12 rounded-[14px] border border-[#F1E6E3] bg-white p-4 sm:col-span-6">
          <h4 className="mb-2 border-b border-dashed border-[#E6D9D6] pb-1.5 text-sm font-bold">
            Monthly compliance
          </h4>
          <MultiLineChart
            labels={ms}
            series={[
              {
                name: "Compliance %",
                color: RFI_COLORS.y,
                data: ms.map(
                  (m) =>
                    aggregateRows(rs.filter((r) => r.r.date.slice(0, 7) === m))
                      .c
                ),
              },
            ]}
            maxOverride={100}
          />
        </div>

        <div className="col-span-12 rounded-[14px] border border-[#F1E6E3] bg-white p-4">
          <h4 className="mb-2 border-b border-dashed border-[#E6D9D6] pb-1.5 text-sm font-bold">
            RFI history (Latest 15)
          </h4>
          <div className="max-h-[260px] overflow-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="sticky top-0 bg-[#FDF1EC] text-left text-[10px] font-bold uppercase text-[#8A1C2B]">
                  <SortableTh
                    label="RFI"
                    active={histSort.key === "no"}
                    dir={histSort.dir}
                    onClick={() => setHistSort((s) => toggleSortState(s, "no"))}
                    className="px-2 py-2"
                  />
                  <SortableTh
                    label="Date"
                    active={histSort.key === "date"}
                    dir={histSort.dir}
                    onClick={() =>
                      setHistSort((s) => toggleSortState(s, "date"))
                    }
                    className="px-2 py-2"
                  />
                  <SortableTh
                    label="Project"
                    active={histSort.key === "project"}
                    dir={histSort.dir}
                    onClick={() =>
                      setHistSort((s) => toggleSortState(s, "project"))
                    }
                    className="px-2 py-2"
                  />
                  <SortableTh
                    label="No"
                    active={histSort.key === "noCount"}
                    dir={histSort.dir}
                    onClick={() =>
                      setHistSort((s) => toggleSortState(s, "noCount"))
                    }
                    className="px-2 py-2"
                  />
                  <SortableTh
                    label="Status"
                    active={histSort.key === "status"}
                    dir={histSort.dir}
                    onClick={() =>
                      setHistSort((s) => toggleSortState(s, "status"))
                    }
                    className="px-2 py-2"
                  />
                </tr>
              </thead>
              <tbody>
                {historyRows.map(({ r, noCount }) => (
                    <tr key={r.id} className="border-b border-[#EEEAE9]">
                      <td className="px-2 py-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenRfi(r.id)}
                          className="font-semibold text-[#1A4FD0] underline"
                        >
                          {r.no}
                        </button>
                      </td>
                      <td className="px-2 py-1.5">{r.date}</td>
                      <td className="px-2 py-1.5">{r.p.n}</td>
                      <td className="px-2 py-1.5 font-bold text-[#d64545]">
                        {noCount}
                      </td>
                      <td className="px-2 py-1.5">
                        <StatusBadge status={r.st} />
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}

function QuestionNoModalBody({
  questionId,
  rows,
  onOpenRfi,
}: {
  questionId: string;
  rows: RfiResponseRow[];
  onOpenRfi: (rfiId: number) => void;
}) {
  const [sort, setSort] = useState<
    SortState<"rfi" | "date" | "project" | "contractor" | "pmc" | "remarks">
  >({ key: null, dir: "asc" });
  const q: RfiQuestion | undefined = RFI_QUESTIONS.find(
    (x) => x.id === questionId
  );
  if (!q) return null;
  const rs = sortRows(
    rows.filter((x) => x.q.id === q.id && x.a === "No"),
    sort,
    {
      rfi: (x) => x.r.no,
      date: (x) => x.r.date,
      project: (x) => x.r.p.n,
      contractor: (x) => x.r.c.n,
      pmc: (x) => x.r.m.n,
      remarks: (x) => x.r.rem[q.id] || "",
    }
  );

  return (
    <>
      <DialogHeader className="border-b border-[#E6D9D6] pb-3 text-left">
        <DialogTitle className="text-lg font-bold text-[#8D1C36]">
          No responses: {q.t}
        </DialogTitle>
        <DialogDescription className="text-xs text-[#6F6A69]">
          {CHECKLISTS[q.ci].title} · {rs.length} RFIs
        </DialogDescription>
      </DialogHeader>

      <div className="rounded-[14px] border border-[#F1E6E3] bg-white p-4">
        <div className="mb-2 flex justify-end">
          <button
            type="button"
            onClick={() =>
              downloadCsv(
                [
                  ["RFI", "Date", "Project", "Contractor", "PMC"],
                  ...rs.map((x) => [
                    x.r.no,
                    x.r.date,
                    x.r.p.n,
                    x.r.c.n,
                    x.r.m.n,
                  ]),
                ],
                `no-responses-${q.id}.csv`
              )
            }
            className="inline-flex items-center gap-1 rounded-lg border border-[#E6D9D6] bg-white px-2.5 py-1 text-xs font-semibold text-[#333] hover:bg-[#FBE9EE]"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>

        <div className="max-h-[420px] overflow-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="sticky top-0 bg-[#FDF1EC] text-left text-[10px] font-bold uppercase text-[#8A1C2B]">
                {(
                  [
                    ["rfi", "RFI"],
                    ["date", "Date"],
                    ["project", "Project"],
                    ["contractor", "Contractor"],
                    ["pmc", "PMC"],
                    ["remarks", "Remarks"],
                  ] as const
                ).map(([key, label]) => (
                  <SortableTh
                    key={key}
                    label={label}
                    active={sort.key === key}
                    dir={sort.dir}
                    onClick={() => setSort((s) => toggleSortState(s, key))}
                    className="px-2 py-2"
                  />
                ))}
              </tr>
            </thead>
            <tbody>
              {rs.map((x, idx) => (
                <tr key={`${x.r.id}-${idx}`} className="border-b border-[#EEEAE9]">
                  <td className="px-2 py-2">
                    <button
                      type="button"
                      onClick={() => onOpenRfi(x.r.id)}
                      className="font-semibold text-[#1A4FD0] underline"
                    >
                      {x.r.no}
                    </button>
                  </td>
                  <td className="px-2 py-2">{x.r.date}</td>
                  <td className="px-2 py-2">{x.r.p.n}</td>
                  <td className="px-2 py-2">{x.r.c.n}</td>
                  <td className="px-2 py-2">{x.r.m.n}</td>
                  <td className="px-2 py-2">{x.r.rem[q.id] || ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

function InfoPair({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[11px] font-bold text-[#6F6A69]">{label}</dt>
      <dd className="mt-0.5 font-semibold text-[#222]">{value}</dd>
    </div>
  );
}

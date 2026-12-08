"use client";

import { useMemo, useRef, useState } from "react";
import { Download, Maximize2, Minimize2, X } from "lucide-react";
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
  VILLAGES,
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
import { cn } from "@/lib/utils";

type ModalState =
  | { type: "rfi"; rfiId: number }
  | { type: "contractor"; contractorId: string }
  | { type: "questionNo"; questionId: string }
  | null;

type RegisterSortKey =
  | "date"
  | "no"
  | "p"
  | "c"
  | "m"
  | "y"
  | "n"
  | "comp";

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
  const [modal, setModal] = useState<ModalState>(null);
  const [expandedCardId, setExpandedCardId] = useState<string | null>(null);

  // RFI Register state
  const [regSearch, setRegSearch] = useState("");
  const [regRespFilter, setRegRespFilter] = useState<"" | "no" | "zero" | "pend">("");
  const [regSortKey, setRegSortKey] = useState<RegisterSortKey>("date");
  const [regSortDir, setRegSortDir] = useState<1 | -1>(-1);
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
  const noResponses = useMemo(
    () =>
      Q0.rows
        .filter((x) => x.a === "No")
        .sort((a, b) => (b.r.date < a.r.date ? -1 : 1)),
    [Q0.rows]
  );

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

  const inspectionMonths = useMemo(
    () =>
      [
        ...new Set(
          Q0.rf.filter((r) => r.i.d).map((r) => r.i.d!.slice(0, 7))
        ),
      ].sort(),
    [Q0.rf]
  );

  const inspectionTrendSeries = useMemo(() => {
    const byMonth = (m: string) =>
      Q0.rf.filter((r) => r.i.d && r.i.d.slice(0, 7) === m);
    return [
      {
        name: "Inspections",
        color: RFI_COLORS.bl,
        data: inspectionMonths.map((m) => byMonth(m).length),
      },
      {
        name: "Avg turnaround days",
        color: RFI_COLORS.am,
        data: inspectionMonths.map((m) => {
          const list = byMonth(m);
          if (!list.length) return null;
          return (
            list.reduce((s, x) => s + (x.i.tat ?? 0), 0) / list.length
          );
        }),
      },
    ];
  }, [Q0.rf, inspectionMonths]);

  // Sorted Contractor Ranking
  const sortedContractors = useMemo(
    () =>
      [...contractorAgg].sort((a, b) =>
        a.c === null
          ? 1
          : b.c === null
            ? -1
            : (b.c - a.c) * sortDir
      ),
    [contractorAgg, sortDir]
  );

  // RFI Register rows
  const registerFiltered = useMemo(() => {
    const s = regSearch.trim().toLowerCase();
    const zero = { y: 0, n: 0, a: 0 };
    const getB = (r: RfiRecord) => Q0.by.get(r) || zero;

    const list = Q0.rf.filter(
      (r) =>
        (!regPreset || regPreset.fn(r)) &&
        (!s || (r.no + r.c.n + r.p.n).toLowerCase().includes(s)) &&
        (!regRespFilter ||
          (regRespFilter === "no"
            ? getB(r).n > 0
            : regRespFilter === "zero"
              ? getB(r).n === 0
              : r.i.s === "Pending"))
    );

    const val = (r: RfiRecord, k: RegisterSortKey): string | number => {
      const b = getB(r);
      switch (k) {
        case "date":
          return r.date;
        case "no":
          return r.no;
        case "p":
          return r.p.n;
        case "c":
          return r.c.n;
        case "m":
          return r.m.n;
        case "y":
          return b.y;
        case "n":
          return b.n;
        case "comp":
          return b.y + b.n ? b.y / (b.y + b.n) : -1;
      }
    };

    return [...list].sort(
      (a, b) => (val(a, regSortKey) > val(b, regSortKey) ? 1 : -1) * regSortDir
    );
  }, [Q0, regPreset, regSearch, regRespFilter, regSortKey, regSortDir]);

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
    if (regSortKey === k) {
      setRegSortDir((d) => (d === 1 ? -1 : 1));
    } else {
      setRegSortKey(k);
      setRegSortDir(1);
    }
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
      village: { title: "Village", opts: VILLAGES.map((v) => [v, v]) },
      grid: {
        title: "Grid",
        opts: ["G-01", "G-02", "G-03", "G-04"].map((g) => [g, g]),
      },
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
            label="Village"
            value={draft.village}
            onChange={(v) => setDraft((d) => ({ ...d, village: v }))}
            options={VILLAGES.map((v) => [v, v])}
          />
          <FilterDropdown
            label="Grid"
            value={draft.grid}
            onChange={(v) => setDraft((d) => ({ ...d, grid: v }))}
            options={["G-01", "G-02", "G-03", "G-04"].map((g) => [g, g])}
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

      <h2 className="mb-3 text-[19px] font-bold text-[#8D1C36]">
        E&amp;S compliance
      </h2>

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
          expanded={expandedCardId === "dist"}
          onToggleExpand={() =>
            setExpandedCardId((id) => (id === "dist" ? null : "dist"))
          }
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
          expanded={expandedCardId === "status"}
          onToggleExpand={() =>
            setExpandedCardId((id) => (id === "status" ? null : "status"))
          }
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
          id="trend"
          title="Compliance trend"
          className="col-span-12 lg:col-span-4"
          expanded={expandedCardId === "trend"}
          onToggleExpand={() =>
            setExpandedCardId((id) => (id === "trend" ? null : "trend"))
          }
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

        {/* Row 3: Overall Compliance Gauge (4 cols) + Contractor Ranking (8 cols) */}
        <RfiCard
          id="gauge"
          title="Overall compliance"
          className="col-span-12 lg:col-span-4"
          expanded={expandedCardId === "gauge"}
          onToggleExpand={() =>
            setExpandedCardId((id) => (id === "gauge" ? null : "gauge"))
          }
        >
          <div className="my-auto text-center">
            <ComplianceGauge value={overallAgg.c} />
            <div className="mt-1 text-xs">
              Applicable <b>{overallAgg.ap.toLocaleString()}</b> · Yes{" "}
              <b className="text-[#2e9e6b]">{overallAgg.y}</b> · No{" "}
              <b className="text-[#d64545]">{overallAgg.n}</b> · N/A{" "}
              <b className="text-[#9aa3b2]">{overallAgg.a}</b>
            </div>
            <div className="mt-1 text-[11px] text-[#6F6A69]">
              Previous period: {fmtPct(prevAgg.c)}
            </div>
          </div>
        </RfiCard>

        <RfiCard
          id="contractor-rank"
          title="Contractor ranking"
          className="col-span-12 lg:col-span-8"
          expanded={expandedCardId === "contractor-rank"}
          onToggleExpand={() =>
            setExpandedCardId((id) =>
              id === "contractor-rank" ? null : "contractor-rank"
            )
          }
          tools={
            <button
              type="button"
              onClick={() => setSortDir((d) => (d === 1 ? -1 : 1))}
              className="rounded-lg border border-[#E6D9D6] bg-white px-2.5 py-1 text-xs font-semibold text-[#333] hover:bg-[#FBE9EE]"
            >
              {sortDir > 0 ? "Highest first" : "Lowest first"} ⇅
            </button>
          }
        >
          <div className="max-h-[340px] overflow-auto">
            <table className="w-full border-collapse text-[13px]">
              <thead>
                <tr className="sticky top-0 bg-[#FDF1EC] text-left text-[11px] font-bold uppercase text-[#8A1C2B]">
                  <th className="border-b-2 border-[#8D1C36] px-2.5 py-2.5">
                    Rank
                  </th>
                  <th className="border-b-2 border-[#8D1C36] px-2.5 py-2.5">
                    Contractor
                  </th>
                  <th className="border-b-2 border-[#8D1C36] px-2.5 py-2.5">
                    ID
                  </th>
                  <th className="border-b-2 border-[#8D1C36] px-2.5 py-2.5">
                    RFIs
                  </th>
                  <th className="border-b-2 border-[#8D1C36] px-2.5 py-2.5">
                    Projects
                  </th>
                  <th className="border-b-2 border-[#8D1C36] px-2.5 py-2.5">
                    Checklists
                  </th>
                  <th className="border-b-2 border-[#8D1C36] px-2.5 py-2.5">
                    Y / N / N/A
                  </th>
                  <th className="border-b-2 border-[#8D1C36] px-2.5 py-2.5">
                    Compliance
                  </th>
                  <th className="border-b-2 border-[#8D1C36] px-2.5 py-2.5">
                    RFIs with No
                  </th>
                  <th className="border-b-2 border-[#8D1C36] px-2.5 py-2.5">
                    Pending
                  </th>
                </tr>
              </thead>
              <tbody>
                {sortedContractors.length === 0 ? (
                  <tr>
                    <td
                      colSpan={10}
                      className="py-6 text-center text-xs text-[#6F6A69]"
                    >
                      No data for the selected filters.
                    </td>
                  </tr>
                ) : (
                  sortedContractors.map((x, idx) => (
                    <tr
                      key={x.k.id}
                      className="border-b border-[#EEEAE9] hover:bg-[#F4F4F4]"
                    >
                      <td className="px-2.5 py-2.5">{idx + 1}</td>
                      <td className="px-2.5 py-2.5">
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
                      <td className="px-2.5 py-2.5">{x.k.id}</td>
                      <td className="px-2.5 py-2.5">{x.rfi}</td>
                      <td className="px-2.5 py-2.5">
                        {uniqueCount(x.rs, (r) => r.r.p.id)}
                      </td>
                      <td className="px-2.5 py-2.5">{x.sub}</td>
                      <td className="px-2.5 py-2.5">
                        <YnCell agg={x} />
                      </td>
                      <td className="px-2.5 py-2.5">
                        <ComplianceBadge value={x.c} />
                      </td>
                      <td className="px-2.5 py-2.5">{x.wno}</td>
                      <td className="px-2.5 py-2.5">{x.pend}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </RfiCard>

        {/* Row 4: Most frequently failed requirements (6) + No responses (6) */}
        <RfiCard
          id="failed-reqs"
          title="Most frequently failed requirements"
          className="col-span-12 lg:col-span-6"
          expanded={expandedCardId === "failed-reqs"}
          onToggleExpand={() =>
            setExpandedCardId((id) =>
              id === "failed-reqs" ? null : "failed-reqs"
            )
          }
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
          <div className="max-h-[340px] overflow-auto">
            <table className="w-full border-collapse text-[13px]">
              <thead>
                <tr className="sticky top-0 bg-[#FDF1EC] text-left text-[11px] font-bold uppercase text-[#8A1C2B]">
                  <th className="border-b-2 border-[#8D1C36] px-2 py-2.5">
                    Rank
                  </th>
                  <th className="border-b-2 border-[#8D1C36] px-2 py-2.5">
                    Checklist
                  </th>
                  <th className="border-b-2 border-[#8D1C36] px-2 py-2.5">
                    Requirement
                  </th>
                  <th className="border-b-2 border-[#8D1C36] px-2 py-2.5">
                    Responses
                  </th>
                  <th className="border-b-2 border-[#8D1C36] px-2 py-2.5">
                    No
                  </th>
                  <th className="border-b-2 border-[#8D1C36] px-2 py-2.5">
                    No %
                  </th>
                  <th className="border-b-2 border-[#8D1C36] px-2 py-2.5">
                    RFIs
                  </th>
                  <th className="border-b-2 border-[#8D1C36] px-2 py-2.5">
                    Projects
                  </th>
                  <th className="border-b-2 border-[#8D1C36] px-2 py-2.5">
                    Contractors
                  </th>
                </tr>
              </thead>
              <tbody>
                {topFailedQuestions.length === 0 ? (
                  <tr>
                    <td
                      colSpan={9}
                      className="py-6 text-center text-xs text-[#6F6A69]"
                    >
                      No requirement marked No.
                    </td>
                  </tr>
                ) : (
                  topFailedQuestions.slice(0, 10).map((x, idx) => (
                    <tr
                      key={x.q.id}
                      className="border-b border-[#EEEAE9] hover:bg-[#F4F4F4]"
                    >
                      <td className="px-2 py-2.5">{idx + 1}</td>
                      <td className="px-2 py-2.5">{SHORT_NAMES[x.q.ci]}</td>
                      <td className="px-2 py-2.5">
                        {x.q.crit ? "⚠ " : ""}
                        {x.q.t}
                      </td>
                      <td className="px-2 py-2.5">{x.t}</td>
                      <td className="px-2 py-2.5">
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
                      <td className="px-2 py-2.5">
                        {fmtPct(x.ap ? (x.n / x.ap) * 100 : null)}
                      </td>
                      <td className="px-2 py-2.5">{x.rfi}</td>
                      <td className="px-2 py-2.5">{x.pj}</td>
                      <td className="px-2 py-2.5">{x.ct}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </RfiCard>

        <RfiCard
          id="no-responses"
          title="No responses"
          className="col-span-12 lg:col-span-6"
          expanded={expandedCardId === "no-responses"}
          onToggleExpand={() =>
            setExpandedCardId((id) =>
              id === "no-responses" ? null : "no-responses"
            )
          }
          onExportCsv={() =>
            downloadCsv(
              [
                ["RFI", "Date", "Contractor", "Checklist", "Requirement"],
                ...noResponses.map((x) => [
                  x.r.no,
                  x.r.date,
                  x.r.c.n,
                  SHORT_NAMES[x.ci],
                  x.q.t,
                ]),
              ],
              "apcrda-es-no-responses.csv"
            )
          }
        >
          <div className="mb-2 flex flex-wrap items-center gap-3 text-xs">
            <span className="text-[20px] font-bold text-[#d64545]">
              {noResponses.length}{" "}
              <span className="text-xs font-semibold">No</span>
            </span>
            <span>
              in <b>{uniqueCount(noResponses, (x) => x.r.id)}</b> RFIs
            </span>
            <span>
              <b>{uniqueCount(noResponses, (x) => x.r.c.id)}</b> contractors
            </span>
          </div>
          <div className="max-h-[300px] overflow-auto">
            <table className="w-full border-collapse text-[13px]">
              <thead>
                <tr className="sticky top-0 bg-[#FDF1EC] text-left text-[11px] font-bold uppercase text-[#8A1C2B]">
                  <th className="border-b-2 border-[#8D1C36] px-2 py-2.5">
                    RFI
                  </th>
                  <th className="border-b-2 border-[#8D1C36] px-2 py-2.5">
                    Date
                  </th>
                  <th className="border-b-2 border-[#8D1C36] px-2 py-2.5">
                    Contractor
                  </th>
                  <th className="border-b-2 border-[#8D1C36] px-2 py-2.5">
                    Requirement
                  </th>
                </tr>
              </thead>
              <tbody>
                {noResponses.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="py-6 text-center text-xs text-[#6F6A69]"
                    >
                      No responses marked No.
                    </td>
                  </tr>
                ) : (
                  noResponses.slice(0, 8).map((x, idx) => (
                    <tr
                      key={`${x.r.id}-${x.q.id}-${idx}`}
                      className="border-b border-[#EEEAE9] hover:bg-[#F4F4F4]"
                    >
                      <td className="px-2 py-2.5">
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
                      <td className="px-2 py-2.5">{x.r.date}</td>
                      <td className="px-2 py-2.5">{x.r.c.n}</td>
                      <td className="px-2 py-2.5">{x.q.t}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </RfiCard>

        {/* Row 5: Project Wise Heatmap */}
        <RfiCard
          id="project-wise"
          title="Project wise"
          className="col-span-12"
          expanded={expandedCardId === "project-wise"}
          onToggleExpand={() =>
            setExpandedCardId((id) =>
              id === "project-wise" ? null : "project-wise"
            )
          }
        >
          <div className="overflow-auto">
            <table className="w-full border-collapse text-[13px]">
              <thead>
                <tr className="bg-[#FDF1EC] text-[11px] font-bold uppercase text-[#8A1C2B]">
                  <th className="border-b-2 border-[#8D1C36] px-2.5 py-2.5 text-left">
                    Project
                  </th>
                  {SHORT_NAMES.map((s) => (
                    <th
                      key={s}
                      className="border-b-2 border-[#8D1C36] px-2.5 py-2.5 text-center"
                    >
                      {s}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {RFI_PROJECTS.map((p) => (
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
                    {SHORT_NAMES.map((_, ci) => {
                      const cell = aggregateRows(
                        Q0.rows.filter(
                          (r) => r.r.p.id === p.id && r.ci === ci
                        )
                      );
                      return (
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
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </RfiCard>

        {/* Row 6: PMC Row (3 columns) */}
        <div className="col-span-12 grid grid-cols-1 gap-4 xl:grid-cols-[1.3fr_1.35fr_0.85fr]">
          <RfiCard
            id="pmc-perf"
            title="PMC performance"
            expanded={expandedCardId === "pmc-perf"}
            onToggleExpand={() =>
              setExpandedCardId((id) => (id === "pmc-perf" ? null : "pmc-perf"))
            }
          >
            <div className="max-h-[340px] overflow-auto">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="sticky top-0 bg-[#FDF1EC] text-left text-[10px] font-bold uppercase text-[#8A1C2B]">
                    <th className="border-b-2 border-[#8D1C36] px-1.5 py-2">
                      PMC
                    </th>
                    <th className="border-b-2 border-[#8D1C36] px-1.5 py-2">
                      RFIs
                    </th>
                    <th className="border-b-2 border-[#8D1C36] px-1.5 py-2">
                      Projects
                    </th>
                    <th className="border-b-2 border-[#8D1C36] px-1.5 py-2">
                      Contractors
                    </th>
                    <th className="border-b-2 border-[#8D1C36] px-1.5 py-2">
                      Y / N / N/A
                    </th>
                    <th className="border-b-2 border-[#8D1C36] px-1.5 py-2">
                      Compliance
                    </th>
                    <th className="border-b-2 border-[#8D1C36] px-1.5 py-2">
                      Top failed requirement
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {pmcAgg.map((x) => {
                    const topFail = aggregateByQuestion(x.rs).sort(
                      (a, b) => b.n - a.n
                    )[0];
                    return (
                      <tr
                        key={x.k.id}
                        className="border-b border-[#EEEAE9] hover:bg-[#F4F4F4]"
                      >
                        <td className="px-1.5 py-2">{x.k.n}</td>
                        <td className="px-1.5 py-2">{x.rfi}</td>
                        <td className="px-1.5 py-2">
                          {uniqueCount(x.rs, (r) => r.r.p.id)}
                        </td>
                        <td className="px-1.5 py-2">
                          {uniqueCount(x.rs, (r) => r.r.c.id)}
                        </td>
                        <td className="px-1.5 py-2">
                          <YnCell agg={x} />
                        </td>
                        <td className="px-1.5 py-2">
                          <ComplianceBadge value={x.c} compact />
                        </td>
                        <td className="px-1.5 py-2">
                          {topFail && topFail.n ? topFail.q.t : "–"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </RfiCard>

          <RfiCard
            id="pmc-insp"
            title="PMC inspection performance"
            expanded={expandedCardId === "pmc-insp"}
            onToggleExpand={() =>
              setExpandedCardId((id) => (id === "pmc-insp" ? null : "pmc-insp"))
            }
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
            <div className="max-h-[340px] overflow-auto">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="sticky top-0 bg-[#FDF1EC] text-left text-[10px] font-bold uppercase text-[#8A1C2B]">
                    <th className="border-b-2 border-[#8D1C36] px-1.5 py-2">
                      PMC
                    </th>
                    <th className="border-b-2 border-[#8D1C36] px-1.5 py-2">
                      Assigned
                    </th>
                    <th className="border-b-2 border-[#8D1C36] px-1.5 py-2">
                      Completed
                    </th>
                    <th className="border-b-2 border-[#8D1C36] px-1.5 py-2">
                      Pending
                    </th>
                    <th className="border-b-2 border-[#8D1C36] px-1.5 py-2">
                      Approved
                    </th>
                    <th className="border-b-2 border-[#8D1C36] px-1.5 py-2">
                      Rejected
                    </th>
                    <th className="border-b-2 border-[#8D1C36] px-1.5 py-2">
                      Avg days
                    </th>
                    <th className="border-b-2 border-[#8D1C36] px-1.5 py-2">
                      Max days
                    </th>
                    <th className="border-b-2 border-[#8D1C36] px-1.5 py-2">
                      Beyond SLA
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {pmcInspectionStats.map((x) => (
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

          <RfiCard
            id="pmc-trend"
            title="PMC inspection trend"
            expanded={expandedCardId === "pmc-trend"}
            onToggleExpand={() =>
              setExpandedCardId((id) =>
                id === "pmc-trend" ? null : "pmc-trend"
              )
            }
          >
            <MultiLineChart
              labels={inspectionMonths}
              series={inspectionTrendSeries}
            />
          </RfiCard>
        </div>

        {/* Row 7: RFI Register */}
        <div ref={registerRef} className="col-span-12">
          <RfiCard
            id="rfi-register"
            title="RFI register"
            expanded={expandedCardId === "rfi-register"}
            onToggleExpand={() =>
              setExpandedCardId((id) =>
                id === "rfi-register" ? null : "rfi-register"
              )
            }
          >
            <div className="mb-2.5 flex flex-wrap items-end gap-2">
              <label className="flex flex-col gap-0.5 text-[11px] font-bold text-[#6F6A69]">
                <span>Search RFI, contractor, project</span>
                <input
                  type="text"
                  value={regSearch}
                  onChange={(e) => {
                    setRegSearch(e.target.value);
                    setRegPage(0);
                  }}
                  className="h-8 w-52 rounded-lg border border-[#E2D6D3] bg-white px-2.5 text-xs font-normal text-[#222] outline-none focus:border-[#8D1C36]"
                />
              </label>

              <label className="flex flex-col gap-0.5 text-[11px] font-bold text-[#6F6A69]">
                <span>Responses</span>
                <select
                  value={regRespFilter}
                  onChange={(e) => {
                    setRegRespFilter(
                      e.target.value as "" | "no" | "zero" | "pend"
                    );
                    setRegPage(0);
                  }}
                  className="h-8 rounded-lg border border-[#E2D6D3] bg-white px-2 text-xs font-medium text-[#222] outline-none focus:border-[#8D1C36]"
                >
                  <option value="">All</option>
                  <option value="no">Has No</option>
                  <option value="zero">Zero No</option>
                  <option value="pend">Pending inspection</option>
                </select>
              </label>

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
                        "Village",
                        "Grid",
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
                          r.v,
                          r.g,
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
                className="h-8 rounded-lg border border-[#8D1C36] bg-[#8D1C36] px-3 text-xs font-semibold text-white transition hover:bg-[#74152B]"
              >
                Export (Excel/CSV)
              </button>

              {regPreset && (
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
              )}
            </div>

            <div className="max-h-[560px] overflow-auto">
              <table className="w-full border-collapse text-[13px]">
                <thead>
                  <tr className="sticky top-0 bg-[#FDF1EC] text-left text-[11px] font-bold uppercase text-[#8A1C2B]">
                    <SortableTh
                      label="RFI"
                      active={regSortKey === "no"}
                      dir={regSortDir}
                      onClick={() => toggleRegisterSort("no")}
                    />
                    <SortableTh
                      label="Date"
                      active={regSortKey === "date"}
                      dir={regSortDir}
                      onClick={() => toggleRegisterSort("date")}
                    />
                    <SortableTh
                      label="Project"
                      active={regSortKey === "p"}
                      dir={regSortDir}
                      onClick={() => toggleRegisterSort("p")}
                    />
                    <th className="whitespace-nowrap border-b-2 border-[#8D1C36] px-2 py-2.5">
                      Work description
                    </th>
                    <SortableTh
                      label="Contractor"
                      active={regSortKey === "c"}
                      dir={regSortDir}
                      onClick={() => toggleRegisterSort("c")}
                    />
                    <SortableTh
                      label="PMC"
                      active={regSortKey === "m"}
                      dir={regSortDir}
                      onClick={() => toggleRegisterSort("m")}
                    />
                    <th className="whitespace-nowrap border-b-2 border-[#8D1C36] px-2 py-2.5">
                      Village
                    </th>
                    <th className="whitespace-nowrap border-b-2 border-[#8D1C36] px-2 py-2.5">
                      Grid
                    </th>
                    <th className="whitespace-nowrap border-b-2 border-[#8D1C36] px-2 py-2.5">
                      Checklists
                    </th>
                    <th className="whitespace-nowrap border-b-2 border-[#8D1C36] px-2 py-2.5">
                      Qs
                    </th>
                    <SortableTh
                      label="Yes"
                      active={regSortKey === "y"}
                      dir={regSortDir}
                      onClick={() => toggleRegisterSort("y")}
                    />
                    <SortableTh
                      label="No"
                      active={regSortKey === "n"}
                      dir={regSortDir}
                      onClick={() => toggleRegisterSort("n")}
                    />
                    <th className="whitespace-nowrap border-b-2 border-[#8D1C36] px-2 py-2.5">
                      N/A
                    </th>
                    <SortableTh
                      label="Compliance"
                      active={regSortKey === "comp"}
                      dir={regSortDir}
                      onClick={() => toggleRegisterSort("comp")}
                    />
                    <th className="whitespace-nowrap border-b-2 border-[#8D1C36] px-2 py-2.5">
                      Risk
                    </th>
                    <th className="whitespace-nowrap border-b-2 border-[#8D1C36] px-2 py-2.5">
                      RFI status
                    </th>
                    <th className="whitespace-nowrap border-b-2 border-[#8D1C36] px-2 py-2.5">
                      Inspection
                    </th>
                    <th className="border-b-2 border-[#8D1C36] px-2 py-2.5" />
                  </tr>
                </thead>
                <tbody>
                  {regPageRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={18}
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
                          <td className="px-2 py-2.5">{r.v}</td>
                          <td className="px-2 py-2.5">{r.g}</td>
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

      {/* Drill-down Modals (RFI Detail, Contractor Profile, No Responses List) */}
      <RfiDrilldownModal
        modal={modal}
        rows={Q0.rows}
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
  className,
  expanded,
  onToggleExpand,
  onExportCsv,
  tools,
  children,
}: {
  id: string;
  title: string;
  className?: string;
  expanded: boolean;
  onToggleExpand: () => void;
  onExportCsv?: () => void;
  tools?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section
      className={cn(
        "flex min-w-0 flex-col rounded-[14px] border border-[#F1E6E3] bg-white p-4 shadow-[0_1px_8px_rgba(120,40,40,0.08)] transition hover:shadow-[0_3px_14px_rgba(120,40,40,0.12)]",
        expanded
          ? "fixed inset-4 z-50 overflow-auto shadow-[0_0_0_100vmax_rgba(26,39,68,0.5)]"
          : className
      )}
    >
      <header className="mb-3 flex items-center justify-between gap-2 border-b border-dashed border-[#E6D9D6] pb-2">
        <h3 className="text-[14px] font-bold text-[#1A1A1A]">{title}</h3>
        <div className="flex shrink-0 items-center gap-1">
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
          <button
            type="button"
            title={expanded ? "Collapse" : "Expand"}
            onClick={onToggleExpand}
            className="grid h-7 w-7 place-items-center rounded-lg border border-[#E6D9D6] bg-white text-[#333] hover:bg-[#FBE9EE]"
          >
            {expanded ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </header>
      <div className="flex flex-1 flex-col">{children}</div>
    </section>
  );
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
  const pt = (ang: number, rad: number) =>
    `${(100 + rad * Math.cos(ang)).toFixed(1)},${(100 + rad * Math.sin(ang)).toFixed(1)}`;

  const slices: { label: string; value: number; color: string }[] = [
    { label: "Yes", value: stats.y, color: TOP_CHART_COLORS.y },
    { label: "No", value: stats.n, color: TOP_CHART_COLORS.n },
    { label: "NA", value: stats.a, color: TOP_CHART_COLORS.na },
  ];

  let startAngle = -Math.PI / 2;
  const paths = slices
    .map((s) => {
      const frac = stats.t ? s.value / stats.t : 0;
      if (!frac) return null;
      const endAngle =
        startAngle + frac * 2 * Math.PI - (frac > 0.999 ? 0.001 : 0);
      const largeArc = frac > 0.5 ? 1 : 0;
      const d = `M${pt(startAngle, R)} A${R},${R} 0 ${largeArc} 1 ${pt(endAngle, R)} L${pt(endAngle, r)} A${r},${r} 0 ${largeArc} 0 ${pt(startAngle, r)}Z`;
      startAngle = endAngle;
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
  const W = 560;
  const H = 340;
  const pl = 46;
  const pr = 14;
  const pt = 14;
  const pb = 62;
  const bw = (W - pl - pr) / Math.max(1, labels.length);
  const xs = (i: number) => pl + (i + 0.5) * bw;
  const ys = (v: number) => pt + ((100 - v) / 100) * (H - pt - pb);

  let d = "";
  let pen = false;
  values.forEach((a, i) => {
    if (a.c === null) {
      pen = false;
      return;
    }
    d += `${pen ? "L" : "M"}${xs(i).toFixed(1)},${ys(a.c).toFixed(1)}`;
    pen = true;
  });

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
      {[0, 20, 40, 60, 80, 100].map((v) => (
        <g key={v}>
          <line
            x1={pl}
            x2={W - pr}
            y1={ys(v)}
            y2={ys(v)}
            stroke="#E4E8F2"
          />
          <text
            x={pl - 6}
            y={ys(v) + 4}
            textAnchor="end"
            className="fill-[#5D6B85] text-[10px]"
          >
            {v}%
          </text>
        </g>
      ))}
      <line x1={pl} x2={W - pr} y1={ys(0)} y2={ys(0)} stroke="#1A2744" />
      {labels.map((lab, i) => (
        <g key={lab + i}>
          <line
            x1={xs(i)}
            x2={xs(i)}
            y1={ys(0)}
            y2={ys(0) + 4}
            stroke="#1A2744"
          />
          <text
            transform={`translate(${xs(i) + 4},${ys(0) + 14}) rotate(-40)`}
            textAnchor="end"
            className="fill-[#5D6B85] text-[10px]"
          >
            {lab}
          </text>
        </g>
      ))}
      {d && (
        <path
          d={d}
          fill="none"
          stroke={TOP_CHART_COLORS.bl}
          strokeWidth={2}
        />
      )}
      {values.map((a, i) =>
        a.c !== null ? (
          <circle
            key={i}
            cx={xs(i)}
            cy={ys(a.c)}
            r={4}
            fill="#FFFFFF"
            stroke={TOP_CHART_COLORS.bl}
            strokeWidth={2}
          >
            <title>{`${labels[i]}: ${fmtPct(a.c)} (Yes ${a.y}, No ${a.n})`}</title>
          </circle>
        ) : null
      )}
    </svg>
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

function YnCell({ agg }: { agg: CountsSummary }) {
  return (
    <span>
      <span className="font-bold text-[#2e9e6b]">{agg.y}</span>/
      <span className="font-bold text-[#d64545]">{agg.n}</span>/
      <span className="font-bold text-[#9aa3b2]">{agg.a}</span>
    </span>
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
}: {
  label: string;
  active: boolean;
  dir: 1 | -1;
  onClick: () => void;
}) {
  return (
    <th
      onClick={onClick}
      className="cursor-pointer whitespace-nowrap border-b-2 border-[#8D1C36] px-2 py-2.5 select-none hover:bg-[#F7E4DC]"
    >
      {label}
      {active ? (dir > 0 ? " ▲" : " ▼") : ""}
    </th>
  );
}

/* ==================== Drill-down Modals ==================== */

function RfiDrilldownModal({
  modal,
  rows,
  onClose,
  onOpenRfi,
}: {
  modal: ModalState;
  rows: RfiResponseRow[];
  onClose: () => void;
  onOpenRfi: (rfiId: number) => void;
}) {
  if (!modal) return null;

  return (
    <Dialog open={Boolean(modal)} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] w-[95vw] max-w-[1000px] overflow-y-auto bg-[#FDF6F4] p-5 sm:max-w-[1000px]">
        {modal.type === "rfi" && <RfiDetailModalBody rfiId={modal.rfiId} />}
        {modal.type === "contractor" && (
          <ContractorProfileModalBody
            contractorId={modal.contractorId}
            onOpenRfi={onOpenRfi}
          />
        )}
        {modal.type === "questionNo" && (
          <QuestionNoModalBody
            questionId={modal.questionId}
            rows={rows}
            onOpenRfi={onOpenRfi}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function RfiDetailModalBody({ rfiId }: { rfiId: number }) {
  const r = RFI_RECORDS[rfiId - 1];
  if (!r) return null;
  const a = aggregateRows(r.rows);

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
            <InfoPair label="Village / grid" value={`${r.v} / ${r.g}`} />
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
              <p className="text-[11px] text-[#6F6A69]">
                {x.t} questions
              </p>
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
  const c = RFI_CONTRACTORS.find((x) => x.id === contractorId);
  if (!c) return null;
  const rf = RFI_RECORDS.filter((r) => r.c.id === c.id);
  const rs = rf.flatMap((r) => r.rows);
  const a = aggregateRows(rs);
  const ms = [...new Set(rs.map((r) => r.r.date.slice(0, 7)))].sort();
  const qFails = aggregateByQuestion(rs)
    .filter((x) => x.n > 0)
    .sort((x, y) => y.n - x.n);
  const repeats = findRepeatIssues(rs);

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
                <th className="border-b-2 border-[#8D1C36] px-2 py-2">
                  Checklist
                </th>
                <th className="border-b-2 border-[#8D1C36] px-2 py-2">RFIs</th>
              </tr>
            </thead>
            <tbody>
              {CHECKLISTS.map((cl, i) => (
                <tr key={cl.title} className="border-b border-[#EEEAE9]">
                  <td className="px-2 py-1.5">{cl.title}</td>
                  <td className="px-2 py-1.5">
                    {uniqueCount(
                      rs.filter((r) => r.ci === i),
                      (r) => r.r.id
                    )}
                  </td>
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
                <th className="border-b-2 border-[#8D1C36] px-2 py-2">
                  Requirement
                </th>
                <th className="border-b-2 border-[#8D1C36] px-2 py-2">
                  Checklist
                </th>
                <th className="border-b-2 border-[#8D1C36] px-2 py-2">No</th>
              </tr>
            </thead>
            <tbody>
              {qFails.slice(0, 8).map((x) => (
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
                  <th className="border-b-2 border-[#8D1C36] px-2 py-2">
                    Project
                  </th>
                  <th className="border-b-2 border-[#8D1C36] px-2 py-2">
                    Requirement
                  </th>
                  <th className="border-b-2 border-[#8D1C36] px-2 py-2">
                    Times
                  </th>
                </tr>
              </thead>
              <tbody>
                {repeats.slice(0, 6).map((x, idx) => (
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
                  <th className="border-b-2 border-[#8D1C36] px-2 py-2">RFI</th>
                  <th className="border-b-2 border-[#8D1C36] px-2 py-2">
                    Date
                  </th>
                  <th className="border-b-2 border-[#8D1C36] px-2 py-2">
                    Project
                  </th>
                  <th className="border-b-2 border-[#8D1C36] px-2 py-2">No</th>
                  <th className="border-b-2 border-[#8D1C36] px-2 py-2">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {[...rf]
                  .sort((x, y) => (y.date < x.date ? -1 : 1))
                  .slice(0, 15)
                  .map((r) => (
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
                        {aggregateRows(r.rows).n}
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
  const q: RfiQuestion | undefined = RFI_QUESTIONS.find(
    (x) => x.id === questionId
  );
  if (!q) return null;
  const rs = rows.filter((x) => x.q.id === q.id && x.a === "No");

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
                <th className="border-b-2 border-[#8D1C36] px-2 py-2">RFI</th>
                <th className="border-b-2 border-[#8D1C36] px-2 py-2">Date</th>
                <th className="border-b-2 border-[#8D1C36] px-2 py-2">
                  Project
                </th>
                <th className="border-b-2 border-[#8D1C36] px-2 py-2">
                  Contractor
                </th>
                <th className="border-b-2 border-[#8D1C36] px-2 py-2">PMC</th>
                <th className="border-b-2 border-[#8D1C36] px-2 py-2">
                  Remarks
                </th>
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

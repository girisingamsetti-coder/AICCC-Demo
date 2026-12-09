// Typed RFI Checklist master data, deterministic sample generator, and aggregation helpers

export const RFI_COLORS = {
  y: "#2e9e6b",
  n: "#d64545",
  na: "#9aa3b2",
  am: "#e0a526",
  bl: "#3a7bd5",
  dr: "#8b1a1a",
} as const;

export const TOP_CHART_COLORS = {
  y: "#5b9f4d",
  n: "#e0575b",
  na: "#7ab8b8",
  pe: "#f28c2e",
  bl: "#4a72a8",
} as const;

export const RFI_PALETTE = [
  "#3a7bd5",
  "#0f9aa8",
  "#e0a526",
  "#8b5cf6",
  "#d64545",
  "#2e9e6b",
  "#ec7a9c",
  "#64748b",
] as const;

export interface ChecklistDef {
  title: string;
  allowNA: boolean;
  questions: [string, string][];
}

export const CHECKLISTS: ChecklistDef[] = [
  {
    title: "Safe Excavation Works",
    allowNA: true,
    questions: [
      [
        "Permit & Planning",
        "Valid Excavation PTW, approved WMS and HIRA available at site and TBT completed before starting work.",
      ],
      [
        "Underground Utilities",
        "All cables, pipelines and other underground services identified, physically marked and required clearance/isolation confirmed before digging.",
      ],
      [
        "Collapse Protection",
        "Excavation inspected and required sloping, benching, shoring or trench box provided before personnel enter; spoil/material kept safely away from the edge.",
      ],
      [
        "Access & Area Protection",
        "Safe ladder/access, hard barricading, warning signs, lighting and traffic/public protection maintained throughout the work.",
      ],
      [
        "Daily Inspection & Close-out",
        "Competent person inspects excavation before each shift and after rain/ground-condition changes; unsafe conditions corrected before restart and permit properly closed after completion.",
      ],
    ],
  },
  {
    title: "Work At Height & Scaffolding Safety",
    allowNA: false,
    questions: [
      [
        "Permit, Competency & Fitness",
        "Before work starts, verify valid Work-at-Height PTW, approved HIRA & WMS, TBT, competent supervision, authorized workers and fitness for work at height.",
      ],
      [
        "Fall Protection",
        "Before exposure to a fall hazard, verify safe working platform with guardrails/toe boards or inspected full-body harness with double lanyard, shock absorber and continuous tie-off to an approved anchorage/lifeline; provide safety net where required.",
      ],
      [
        "Safe Access, Inspection & Work Zone",
        "Before each shift, verify scaffold/ladder condition and Green Tag, safe access/egress, barricaded drop zone, housekeeping and safe weather conditions; re-inspect after any modification or adverse weather.",
      ],
    ],
  },
  {
    title: "Working On Live Roads Safety",
    allowNA: true,
    questions: [
      [
        "Plan, Permit & Approval",
        "Before work starts, verify approved Traffic Management Plan (TMP), HIRA, WMS, CESMP and valid PTW are available, required joint inspection/authority approval is completed, and workers receive live-road TBT/induction.",
      ],
      [
        "Traffic Separation & Public Protection",
        "Before opening the work zone, verify advance warning signs, cones/delineators, physical/crash barriers, diversion arrangements and trained flagmen/traffic controllers are correctly positioned as per the approved TMP; provide functional warning lights/arrow boards for night or low visibility.",
      ],
      [
        "Safe Work Zone, Monitoring & Reopening",
        "Throughout the work, keep workers, plant, materials and spoil within the protected work zone, maintain safe public/traffic access and high-visibility PPE; after completion, remove hazards and reopen the road only after joint inspection and final clearance.",
      ],
    ],
  },
  {
    title: "Safe Lifting Operations",
    allowNA: true,
    questions: [
      [
        "Permit, Plan & Competency",
        "Before every lift, verify valid Lifting PTW, approved HIRA/WMS and Lift Plan where applicable; valid TPI certificates for the crane and lifting accessories; and competent/authorized operator, rigger/slinger and signalman, with lift-specific TBT completed.",
      ],
      [
        "Crane, Load & Stability",
        "Before lifting, verify firm ground, outriggers fully deployed on suitable mats/pads, crane safety devices functional, lifting gear inspected, load weight within SWL/capacity, and safe clearance from power lines, excavations and structures.",
      ],
      [
        "Lift Zone & Safe Execution",
        "Throughout the lift, maintain barricaded exclusion zone, no person under suspended load, designated signalman and clear communication, tag lines where required, and continuous wind/weather monitoring; suspend the lift immediately if conditions become unsafe.",
      ],
    ],
  },
  {
    title: "Safe Concrete Works Using Transit Mixer",
    allowNA: true,
    questions: [
      [
        "Permit, Planning & People",
        "Before every concrete pour, verify approved HIRA, WMS, Concrete Pour Plan, PTW/RFI and joint pre-pour approval; conduct TBT and ensure trained/authorized workers with required PPE and competent supervision.",
      ],
      [
        "Plant, Platform & Electrical Safety",
        "Before starting the pour, verify Transit Mixer/Boom Placer fitness and safe positioning, stable access/ground, wheel chocks/outriggers as applicable, safe formwork/scaffold/working platform, and inspected vibrators/electrical supply with ELCB/RCCB protection.",
      ],
      [
        "Pour Zone & Safe Execution",
        "Throughout concreting, maintain a controlled/barricaded work zone, trained banksman for vehicle movement/Reversing, safe chute/pump operation, required PPE, good housekeeping and continuous competent supervision; stop work immediately for any unsafe condition.",
      ],
    ],
  },
  {
    title: "Safe Blasting Activities",
    allowNA: true,
    questions: [
      [
        "Permit, Plan & Competency",
        "Before each blast, verify valid statutory/explosive licences, approved Blast Design, HIRA, WMS and PTW; required approval obtained; and a licensed blaster/shot-firer is present with trained personnel and TBT completed.",
      ],
      [
        "Blast Zone & Public Protection",
        "Before firing, verify the approved danger/exclusion zone is fully secured and cleared, warning signs/sirens and sentries are in position, traffic/public access is controlled, required fly-rock protection is provided, and emergency arrangements are ready.",
      ],
      [
        "Controlled Firing & Post-Blast Clearance",
        "Blasting shall be initiated only by the licensed blaster from the designated safe location; after firing, keep the area isolated until the required post-blast inspection is completed, confirm no misfire/unsafe condition, issue All Clear, account for explosives and formally close the PTW.",
      ],
    ],
  },
  {
    title: "General OHS Site Inspection",
    allowNA: true,
    questions: [
      [
        "Permit, Planning & Risk Control",
        "Before work starts, verify approved HIRA/JSA, WMS, valid PTW/RFI and applicable statutory/technical approvals are available at site and activity-specific controls are implemented.",
      ],
      [
        "People, Competency & PPE",
        "Before deployment, verify workers are inducted, trained and medically/technically fit where applicable, daily TBT is completed, competent/authorized persons and adequate supervision are provided, and required general/task-specific PPE is correctly worn.",
      ],
      [
        "Safe Work Area & Access",
        "Throughout the activity, maintain barricading, warning signage, safe access/egress, good housekeeping and public/unauthorized-person protection, with appropriate controls for work at height, excavation and live-road activities where applicable.",
      ],
      [
        "Plant, Equipment & Critical Controls",
        "Before use, verify plant, machinery, electrical systems, tools and lifting equipment are inspected/certified where required, operators are authorized, guards/safety devices are functional, electrical protection is provided and activity-specific critical controls are in place.",
      ],
      [
        "Monitoring, Emergency & Close-out",
        "During and after work, ensure continuous/periodic OHS inspection, emergency arrangements, immediate correction of unsafe conditions, incident/near-miss reporting, safe removal of personnel/tools/materials, and formal PTW/RFI closure after satisfactory completion.",
      ],
    ],
  },
];

export const SHORT_NAMES = [
  "Excavation",
  "Work at Height",
  "Live Roads",
  "Lifting",
  "Concrete",
  "Blasting",
  "General OHS",
] as const;

export const TOP_CARD_NAMES = [
  "Excavation",
  "Work at Height & Scaffolding",
  "Live Roads",
  "Lifting Operations",
  "Concrete Works",
  "Blasting",
  "General OHS",
] as const;

export const TOP_CARD_MULTILINE: string[][] = [
  ["Excavation"],
  ["Work at Height", "& Scaffolding"],
  ["Live Roads"],
  ["Lifting", "Operations"],
  ["Concrete Works"],
  ["Blasting"],
  ["General OHS"],
];

const CRITICAL_TITLES = new Set([
  "Underground Utilities",
  "Collapse Protection",
  "Fall Protection",
  "Traffic Separation & Public Protection",
  "Crane, Load & Stability",
  "Blast Zone & Public Protection",
  "Controlled Firing & Post-Blast Clearance",
  "Plant, Equipment & Critical Controls",
]);

export interface RfiQuestion {
  id: string;
  ci: number;
  j: number;
  t: string;
  d: string;
  na: boolean;
  crit: boolean;
}

export const RFI_QUESTIONS: RfiQuestion[] = [];
CHECKLISTS.forEach((c, i) =>
  c.questions.forEach((q, j) =>
    RFI_QUESTIONS.push({
      id: `C${i + 1}-Q${j + 1}`,
      ci: i,
      j: j + 1,
      t: q[0],
      d: q[1],
      na: c.allowNA,
      crit: CRITICAL_TITLES.has(q[0]),
    })
  )
);

export const VILLAGES = [
  "Venkatapalem",
  "Rayapudi",
  "Lingayapalem",
  "Nelapadu",
  "Mandadam",
  "Thullur",
  "Krishnayapalem",
  "Uddandarayunipalem",
] as const;

const VILLAGE_COORDS: Record<string, [number, number]> = Object.fromEntries(
  VILLAGES.map((v, i) => [
    v,
    [16.5 + (i % 4) * 0.025, 80.47 + Math.floor(i / 4) * 0.04 + (i % 3) * 0.01],
  ])
);

export interface RfiProject {
  id: string;
  n: string;
  v: string;
  g: string;
  c: number[];
  m: number;
}

export const RFI_PROJECTS: RfiProject[] = [
  "E3 Trunk Road Package",
  "E6 Road Package",
  "N9 Road Package",
  "Storm Water Drain Pkg 2",
  "Reservoir & ESR Pkg",
  "Utility Duct Pkg",
  "Iconic Building Foundation Pkg",
  "Bridge Approach Pkg",
].map((n, i) => ({
  id: "P" + String(i + 1).padStart(2, "0"),
  n: "Sample – " + n,
  v: VILLAGES[i],
  g: "G-0" + (1 + (i % 4)),
  c: [i % 8, (i + 2) % 8],
  m: i % 4,
}));

export interface RfiContractor {
  id: string;
  n: string;
  b: number;
}

const CONTRACTOR_NAMES = [
  "NCC",
  "BSR",
  "MEIL",
  "BSCPL",
  "KPC",
  "KMV",
  "L&T",
  "SPCL",
] as const;

const CONTRACTOR_BASE_RATES = [0.03, 0.06, 0.12, 0.08, 0.17, 0.04, 0.09, 0.05];

export const RFI_CONTRACTORS: RfiContractor[] = CONTRACTOR_NAMES.map(
  (n, i) => ({
    id: "CT0" + (i + 1),
    n,
    b: CONTRACTOR_BASE_RATES[i],
  })
);

export interface RfiPmc {
  id: string;
  n: string;
}

export const RFI_PMCS: RfiPmc[] = [
  "PMC Alpha",
  "PMC Beta",
  "PMC Gamma",
  "PMC Delta",
].map((n, i) => ({ id: "PM0" + (i + 1), n }));

const WORK_DESCRIPTIONS = [
  "Box culvert excavation",
  "Trench for utility duct",
  "Scaffold erection for pier",
  "Crane lift of precast girder",
  "Retaining wall concrete pour",
  "Median works on live carriageway",
  "Rock blasting for foundation",
  "Footing reinforcement",
];

const SAMPLE_REMARKS = [
  "Sample: item pending at site",
  "Sample: document not available",
  "Sample: rectification in progress",
  "Sample: not verified before start",
];

export const RFI_SLA_DAYS = 3;
export const RFI_STATUSES = [
  "Approved",
  "Pending",
  "Rejected / Returned",
] as const;

export type AnswerValue = "Yes" | "No" | "N/A";

export interface RfiResponseRow {
  r: RfiRecord;
  ci: number;
  q: RfiQuestion;
  a: AnswerValue;
}

export interface RfiRecord {
  id: number;
  no: string;
  date: string;
  p: RfiProject;
  c: RfiContractor;
  m: RfiPmc;
  w: string;
  v: string;
  g: string;
  lat: number;
  lon: number;
  cl: number[];
  res: Record<string, AnswerValue>;
  rem: Record<string, string>;
  i: {
    s: "Pending" | "Completed";
    d: string | null;
    tat: number | null;
    rm: string;
  };
  st: "Approved" | "Pending" | "Rejected / Returned";
  rows: RfiResponseRow[];
}

export const RFI_TODAY = new Date("2026-11-28T00:00:00Z");

export function toIso(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function dayOffset(o: number): Date {
  return new Date(RFI_TODAY.getTime() - o * 864e5);
}

function buildSampleRfis(): RfiRecord[] {
  let sd = 11;
  const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const pick = <T,>(a: readonly T[]): T => a[Math.floor(rnd() * a.length)];

  const records: RfiRecord[] = [];
  for (let k = 1; k <= 340; k++) {
    const age = Math.floor(Math.pow(rnd(), 1.3) * 240);
    const p = pick(RFI_PROJECTS);
    const c = RFI_CONTRACTORS[pick(p.c)];
    const m = RFI_PMCS[p.m];
    const s = new Set<number>();
    if (rnd() < 0.6) s.add(6);
    const n = 1 + Math.floor(rnd() * 3);
    while (s.size < n) s.add(Math.floor(rnd() * 7));

    const tr = c.b > 0.1 ? (age < 60 ? 1.35 : 0.9) : age < 60 ? 0.7 : 1.05;
    const res: Record<string, AnswerValue> = {};
    const rem: Record<string, string> = {};
    let nn = 0;

    const cl = [...s].sort((a, b) => a - b);
    cl.forEach((ci) => {
      const bypassAllNA =
        CHECKLISTS[ci].allowNA &&
        rnd() < (c.b > 0.12 ? 0.14 : c.b > 0.08 ? 0.08 : 0.04);
      RFI_QUESTIONS.filter((q) => q.ci === ci).forEach((q) => {
        if (bypassAllNA) {
          res[q.id] = "N/A";
          return;
        }
        const pn = Math.min(
          0.6,
          c.b * tr * (q.crit ? 1.5 : 1) * (1 + RFI_PROJECTS.indexOf(p) * 0.05)
        );
        const a: AnswerValue =
          rnd() < pn ? "No" : q.na && rnd() < 0.07 ? "N/A" : "Yes";
        res[q.id] = a;
        if (a === "No") {
          nn++;
          rem[q.id] = pick(SAMPLE_REMARKS);
        }
      });
    });

    const pend = age < 8 ? rnd() < 0.7 : rnd() < 0.03;
    const gap = 1 + Math.floor(rnd() * (rnd() < 0.12 ? 9 : 3));
    const idt = pend ? null : toIso(dayOffset(Math.max(0, age - gap)));
    const rej = nn >= 4 || rnd() < 0.04;
    const [la, lo] = VILLAGE_COORDS[p.v];
    const date = toIso(dayOffset(age));

    const rec: RfiRecord = {
      id: k,
      no: "SMP-RFI-" + (1000 + k),
      date,
      p,
      c,
      m,
      w: pick(WORK_DESCRIPTIONS),
      v: p.v,
      g: p.g,
      lat: la + (rnd() - 0.5) * 0.02,
      lon: lo + (rnd() - 0.5) * 0.02,
      cl,
      res,
      rem,
      i: {
        s: pend ? "Pending" : "Completed",
        d: idt,
        tat:
          idt === null
            ? null
            : Math.round(
                (new Date(idt).getTime() - new Date(date).getTime()) / 864e5
              ),
        rm: pend
          ? ""
          : rej
            ? "Sample: corrective action required before next activity"
            : "Sample: work found satisfactory",
      },
      st: pend ? "Pending" : rej ? "Rejected / Returned" : "Approved",
      rows: [],
    };
    rec.rows = rec.cl.flatMap((ci) =>
      RFI_QUESTIONS.filter((q) => q.ci === ci).map((q) => ({
        r: rec,
        ci,
        q,
        a: res[q.id],
      }))
    );
    records.push(rec);
  }
  return records;
}

export const RFI_RECORDS: RfiRecord[] = buildSampleRfis();

// ---------- Aggregation & Query Helpers ----------

export interface CountsSummary {
  y: number;
  n: number;
  a: number;
  t: number;
  ap: number;
  c: number | null;
}

export interface RfiFilterState {
  dr: string;
  from: string;
  to: string;
  project: string;
  contractor: string;
  pmc: string;
  cl: string;
  status: string;
  insp: string;
  cls: string;
}

export const INITIAL_RFI_FILTERS = (): RfiFilterState => ({
  dr: "all",
  from: "",
  to: "",
  project: "",
  contractor: "",
  pmc: "",
  cl: "",
  status: "",
  insp: "",
  cls: "",
});

export function classifyRisk(noCount: number, h = 2, c = 4): string {
  if (noCount === 0) return "Compliant";
  if (noCount >= c) return "Critical Review";
  if (noCount >= h) return "High Attention";
  return "Needs Attention";
}

export const RISK_COLORS: Record<string, string> = {
  Compliant: RFI_COLORS.y,
  "Needs Attention": RFI_COLORS.am,
  "High Attention": RFI_COLORS.n,
  "Critical Review": RFI_COLORS.dr,
};

export function aggregateRows(rs: { a: AnswerValue }[]): CountsSummary {
  let y = 0;
  let n = 0;
  let a = 0;
  for (const r of rs) {
    if (r.a === "Yes") y++;
    else if (r.a === "No") n++;
    else a++;
  }
  const ap = y + n;
  return { y, n, a, t: y + n + a, ap, c: ap ? (y / ap) * 100 : null };
}

export function fmtPct(v: number | null): string {
  return v === null ? "N/A" : v.toFixed(1) + "%";
}

export function complianceColor(v: number | null): string {
  if (v === null) return RFI_COLORS.na;
  if (v >= 90) return RFI_COLORS.y;
  if (v >= 80) return RFI_COLORS.am;
  return RFI_COLORS.n;
}

export function groupBy<T, K>(arr: T[], fn: (item: T) => K): Map<K, T[]> {
  const m = new Map<K, T[]>();
  for (const x of arr) {
    const k = fn(x);
    const list = m.get(k);
    if (list) list.push(x);
    else m.set(k, [x]);
  }
  return m;
}

export function uniqueCount<T, K>(arr: T[], fn: (item: T) => K): number {
  return new Set(arr.map(fn)).size;
}

export interface RfiQueryResult {
  rf: RfiRecord[];
  rows: RfiResponseRow[];
  by: Map<RfiRecord, { y: number; n: number; a: number }>;
}

export function queryRfis(f: RfiFilterState): RfiQueryResult {
  const rf0 = RFI_RECORDS.filter(
    (r) =>
      (!f.from || r.date >= f.from) &&
      (!f.to || r.date <= f.to) &&
      (!f.project || r.p.id === f.project) &&
      (!f.contractor || r.c.id === f.contractor) &&
      (!f.pmc || r.m.id === f.pmc) &&
      (f.cl === "" || r.cl.includes(+f.cl)) &&
      (!f.status || r.st === f.status) &&
      (!f.insp || r.i.s === f.insp)
  );

  let rows = rf0
    .flatMap((r) => r.rows)
    .filter((x) => f.cl === "" || x.ci === +f.cl);

  const by = new Map<RfiRecord, { y: number; n: number; a: number }>();
  for (const x of rows) {
    let b = by.get(x.r);
    if (!b) {
      b = { y: 0, n: 0, a: 0 };
      by.set(x.r, b);
    }
    if (x.a === "Yes") b.y++;
    else if (x.a === "No") b.n++;
    else b.a++;
  }

  let rf = rf0;
  if (f.cls) {
    rf = rf0.filter((r) => by.has(r) && classifyRisk(by.get(r)!.n) === f.cls);
    const set = new Set(rf);
    rows = rows.filter((x) => set.has(x.r));
  }
  return { rf, rows, by };
}

export function previousPeriodFilters(f: RfiFilterState): RfiFilterState {
  if (!f.from || !f.to) return { ...f, from: "0", to: "0" };
  const a = new Date(f.from).getTime();
  const b = new Date(f.to).getTime();
  const lenDays = (b - a) / 864e5 + 1;
  return {
    ...f,
    from: toIso(new Date(a - lenDays * 864e5)),
    to: toIso(new Date(a - 864e5)),
  };
}

export function resolveDateRange(dr: string): { from: string; to: string } {
  const y = RFI_TODAY.getUTCFullYear();
  const m = RFI_TODAY.getUTCMonth();
  const utc = (yy: number, mm: number, dd: number) =>
    toIso(new Date(Date.UTC(yy, mm, dd)));

  if (!dr || dr === "all") return { from: "", to: "" };
  if (dr === "thisM") return { from: utc(y, m, 1), to: toIso(RFI_TODAY) };
  if (dr === "lastM") return { from: utc(y, m - 1, 1), to: utc(y, m, 0) };
  if (dr === "ytd") return { from: utc(y, 0, 1), to: toIso(RFI_TODAY) };
  return { from: toIso(dayOffset(+dr - 1)), to: toIso(RFI_TODAY) };
}

export interface EntityAgg<K> extends CountsSummary {
  k: K;
  rs: RfiResponseRow[];
  rfi: number;
  sub: number;
  wno: number;
  pend: number;
}

export function aggregateByEntity<K>(
  q: RfiQueryResult,
  kf: (row: RfiResponseRow) => K
): EntityAgg<K>[] {
  return [...groupBy(q.rows, kf)].map(([k, rs]) => {
    const rfiSet = new Set(rs.map((r) => r.r));
    return {
      k,
      rs,
      ...aggregateRows(rs),
      rfi: rfiSet.size,
      sub: uniqueCount(rs, (r) => `${r.r.id}|${r.ci}`),
      wno: uniqueCount(
        rs.filter((r) => r.a === "No"),
        (r) => r.r.id
      ),
      pend: [...rfiSet].filter((r) => r.i.s === "Pending").length,
    };
  });
}

export interface QuestionAgg extends CountsSummary {
  q: RfiQuestion;
  rfi: number;
  pj: number;
  ct: number;
}

export function aggregateByQuestion(rows: RfiResponseRow[]): QuestionAgg[] {
  const m = groupBy(rows, (r) => r.q.id);
  return RFI_QUESTIONS.map((q) => {
    const rs = m.get(q.id) || [];
    const nr = rs.filter((r) => r.a === "No");
    return {
      q,
      ...aggregateRows(rs),
      rfi: uniqueCount(nr, (r) => r.r.id),
      pj: uniqueCount(nr, (r) => r.r.p.id),
      ct: uniqueCount(nr, (r) => r.r.c.id),
    };
  });
}

export interface RepeatNonCompliance {
  c: RfiContractor;
  p: RfiProject;
  q: RfiQuestion;
  n: number;
  f: string;
  l: string;
  no: string[];
}

export function findRepeatIssues(
  rows: RfiResponseRow[]
): RepeatNonCompliance[] {
  return [
    ...groupBy(
      rows.filter((x) => x.a === "No"),
      (x) => `${x.r.c.id}|${x.r.p.id}|${x.q.id}`
    ),
  ]
    .filter(([, v]) => v.length >= 2)
    .map(([, v]) => {
      const sorted = v.map((x) => x.r).sort((a, b) => (a.date < b.date ? -1 : 1));
      return {
        c: v[0].r.c,
        p: v[0].r.p,
        q: v[0].q,
        n: v.length,
        f: sorted[0].date,
        l: sorted[sorted.length - 1].date,
        no: sorted.map((x) => x.no),
      };
    })
    .sort((a, b) => b.n - a.n);
}

export function niceTicks(
  mx: number,
  n = 5,
  int = false
): { max: number; st: number } {
  if (mx <= 0) return { max: int ? 1 : 100, st: 1 };
  const raw = mx / n;
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  const f = raw / p;
  let st = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 3 ? 3 : f <= 5 ? 5 : 10) * p;
  if (int) st = Math.max(1, st);
  return { max: Math.ceil(mx / st) * st, st };
}

export function downloadCsv(rows: (string | number | null | undefined)[][], filename: string) {
  const csv = rows
    .map((r) =>
      r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")
    )
    .join("\n");
  const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

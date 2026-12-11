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
  Activity,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Download,
  Search,
  Video,
  VideoOff,
  X,
} from "lucide-react";
import {
  CCTV_REPORT_DATA,
  MOCK_CCTV_REPORT_DATA,
  hasReadingsOnDate,
  type CctvReportCamera,
  type CctvReportDataset,
} from "@/lib/cctv-report-data";
import { cn } from "@/lib/utils";

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const G = "#16a34a";
const R = "#dc2626";
const MR = "#8b1e3f";

function getTodayLabel(): string {
  const now = new Date();
  return `${String(now.getDate()).padStart(2, "0")}-${MONTHS[now.getMonth()]}`;
}

function ch0(c: CctvReportCamera, date: string, slotIdx: number): string {
  return (c.log[date] || "")[slotIdx] || "-";
}

function lastSlotForDate(cams: CctvReportCamera[], date: string): number {
  let m = -1;
  for (const c of cams) {
    const s = c.log[date] || "";
    for (let i = s.length - 1; i > m; i--) {
      if (s[i] !== "-") {
        m = i;
        break;
      }
    }
  }
  return m;
}

function countAtSlot(
  cams: CctvReportCamera[],
  date: string,
  slotIdx: number
): [number, number] {
  let a = 0;
  let b = 0;
  for (const c of cams) {
    const x = ch0(c, date, slotIdx);
    if (x === "A") a++;
    else if (x === "I") b++;
  }
  return [a, b];
}

function dayStatus(c: CctvReportCamera, date: string): string {
  const s = (c.log[date] || "").replace(/-/g, "");
  return s ? s.slice(-1) : "-";
}

function countTransitions(s: string): number {
  let t = 0;
  let prev = "";
  for (const x of s) {
    if (x !== "-") {
      if (prev && x !== prev) t++;
      prev = x;
    }
  }
  return t;
}

function pct(a: number, b: number): number | null {
  return a + b ? Math.round((a / (a + b)) * 1000) / 10 : null;
}

function fmtPct(v: number | null): string {
  return v == null ? "–" : `${v}%`;
}

function cameraType(name: string): "PTZ" | "Bullet" {
  return /PTZ/i.test(name) ? "PTZ" : "Bullet";
}

function fmtHalfHourMinutes(n: number): string {
  return `${Math.floor(n / 2)}h ${(n % 2) * 30}m`;
}

interface CameraDayInfo {
  now: string;
  dn: number;
  rd: number;
  st: number;
  days: number;
  rn: number;
  up: number | null;
  pat: string;
}

function computeCameraInfo(
  dataset: CctvReportDataset,
  c: CctvReportCamera,
  date: string,
  slotIdx: number
): CameraDayInfo {
  const s = (c.log[date] || "").slice(0, slotIdx + 1);
  let dn = 0;
  let rd = 0;
  let prev = "";
  for (const x of s) {
    if (x === "-") continue;
    if (x === "I") dn++;
    if (prev === "A" && x === "I") rd++;
    prev = x;
  }

  let st = slotIdx;
  while (st > 0 && ch0(c, date, st - 1) === "I") st--;

  let days = 0;
  const dateIdx = dataset.dates.indexOf(date);
  const activeDatesUpTo = dataset.dates
    .filter((d) => hasReadingsOnDate(dataset, d))
    .filter((d) => dataset.dates.indexOf(d) <= dateIdx)
    .reverse();

  for (const d of activeDatesUpTo) {
    if (dayStatus(c, d) === "I") days++;
    else break;
  }

  const rn = s.replace(/-/g, "").length;
  const now = ch0(c, date, slotIdx);
  const pat =
    now === "I"
      ? dn === rn
        ? "Down all day"
        : "Intermittent"
      : now === "A"
        ? dn
          ? "Recovered"
          : "Stable"
        : "No reading";

  return {
    now,
    dn,
    rd,
    st,
    days,
    rn,
    up: rn ? Math.round(((rn - dn) / rn) * 100) : null,
    pat,
  };
}

function defaultDateForDataset(
  dataset: CctvReportDataset,
  todayLabel: string
): string {
  const withData = dataset.dates.filter((d) => hasReadingsOnDate(dataset, d));
  if (hasReadingsOnDate(dataset, todayLabel)) return todayLabel;
  if (withData.length > 0) return withData[withData.length - 1];
  return dataset.dates[0];
}

export function CctvReportView() {
  const todayLabel = useMemo(() => getTodayLabel(), []);
  const [useMock, setUseMock] = useState(true);
  const dataset = useMock ? MOCK_CCTV_REPORT_DATA : CCTV_REPORT_DATA;

  const [selectedDate, setSelectedDate] = useState(() =>
    defaultDateForDataset(MOCK_CCTV_REPORT_DATA, getTodayLabel())
  );
  const [selectedSlot, setSelectedSlot] = useState(() => {
    const d = defaultDateForDataset(MOCK_CCTV_REPORT_DATA, getTodayLabel());
    const cams = MOCK_CCTV_REPORT_DATA.cameras.filter(
      (c) => c.avail === "Available"
    );
    return Math.max(lastSlotForDate(cams, d), 0);
  });

  // Camera wise status table filters
  const [attnQuery, setAttnQuery] = useState("");
  const [attnProject, setAttnProject] = useState("all");
  const [attnType, setAttnType] = useState<"all" | "PTZ" | "Bullet">("all");
  const [attnStatus, setAttnStatus] = useState<"all" | "I" | "A">("all");
  const [attnPattern, setAttnPattern] = useState("all");

  // Detailed Report table filters
  const [repQuery, setRepQuery] = useState("");
  const [repProject, setRepProject] = useState("all");
  const [repAvail, setRepAvail] = useState<"all" | "Available" | "Not Available">(
    "all"
  );
  const [repType, setRepType] = useState<"all" | "PTZ" | "Bullet">("all");
  const [repStatus, setRepStatus] = useState<"all" | "A" | "I" | "NA">("all");
  const [repFreqFail, setRepFreqFail] = useState<"all" | "Yes" | "No">("all");
  const [detailExpandedDate, setDetailExpandedDate] = useState<string | null>(
    null
  );

  const availableCameras = useMemo(
    () => dataset.cameras.filter((c) => c.avail === "Available"),
    [dataset]
  );

  const isFutureDate = (d: string) => {
    const ti = dataset.dates.indexOf(todayLabel);
    return ti >= 0 && dataset.dates.indexOf(d) > ti;
  };

  function handleDateChange(nextDate: string) {
    setSelectedDate(nextDate);
    setSelectedSlot(Math.max(lastSlotForDate(availableCameras, nextDate), 0));
  }

  function handleMockToggle(checked: boolean) {
    setUseMock(checked);
    const nextDataset = checked ? MOCK_CCTV_REPORT_DATA : CCTV_REPORT_DATA;
    const nextCams = nextDataset.cameras.filter((c) => c.avail === "Available");
    const nextDate = defaultDateForDataset(nextDataset, todayLabel);
    setSelectedDate(nextDate);
    setSelectedSlot(Math.max(lastSlotForDate(nextCams, nextDate), 0));
    setDetailExpandedDate(null);
  }

  const projectsGrouped = useMemo(() => {
    const m = new Map<
      number,
      { sno: number; name: string; cs: CctvReportCamera[] }
    >();
    for (const c of dataset.cameras) {
      if (!m.has(c.sno)) m.set(c.sno, { sno: c.sno, name: c.project, cs: [] });
      m.get(c.sno)!.cs.push(c);
    }
    return [...m.values()];
  }, [dataset]);

  const dateHasReadings = useMemo(
    () => lastSlotForDate(availableCameras, selectedDate) >= 0,
    [availableCameras, selectedDate]
  );

  // Dashboard metrics
  const dashData = useMemo(() => {
    const [activeCount, inactiveCount] = countAtSlot(
      availableCameras,
      selectedDate,
      selectedSlot
    );
    const availProjects = projectsGrouped.filter(
      (p) => p.cs[0]?.avail === "Available"
    );
    const uptimePct = pct(activeCount, inactiveCount);

    const cameraInfos = availableCameras.map((c) => ({
      c,
      ...computeCameraInfo(dataset, c, selectedDate, selectedSlot),
    }));

    const projectStats = availProjects.map((p) => ({
      p,
      a: p.cs.filter((c) => ch0(c, selectedDate, selectedSlot) === "A").length,
      b: p.cs.filter((c) => ch0(c, selectedDate, selectedSlot) === "I").length,
    }));

    const okProjects = projectStats.filter((x) => x.a > 0 && x.b === 0);
    const zeroProjects = projectStats.filter((x) => x.b > 0 && x.a === 0);

    const typeUptime = (t: "PTZ" | "Bullet") =>
      pct(
        cameraInfos.filter((r) => r.now === "A" && cameraType(r.c.name) === t)
          .length,
        cameraInfos.filter((r) => r.now === "I" && cameraType(r.c.name) === t)
          .length
      );

    const neverActiveCount = cameraInfos.filter(
      (r) => r.dn > 0 && r.dn === r.rn
    ).length;

    const repeatedDisconnects = cameraInfos.filter((r) => r.rd >= 2).length;
    const consecutiveDowntime = cameraInfos.filter((r) => r.days >= 2).length;
    const ptzCount = availableCameras.filter(
      (c) => cameraType(c.name) === "PTZ"
    ).length;
    const bulletCount = availableCameras.length - ptzCount;
    const activePtz = cameraInfos.filter(
      (r) => r.now === "A" && cameraType(r.c.name) === "PTZ"
    ).length;
    const activeBullet = cameraInfos.filter(
      (r) => r.now === "A" && cameraType(r.c.name) === "Bullet"
    ).length;

    const insights = [
      { label: "Overall Camera Availability", value: fmtPct(uptimePct), tone: "" },
      { label: "PTZ Camera Uptime", value: fmtPct(typeUptime("PTZ")), tone: "" },
      {
        label: "Bullet Camera Uptime",
        value: fmtPct(typeUptime("Bullet")),
        tone: "",
      },
      {
        label: "Projects with 100% Camera Availability",
        value: String(okProjects.length),
        tone: "g",
      },
      {
        label: "Projects with Zero Camera Availability",
        value: String(zeroProjects.length),
        tone: zeroProjects.length ? "r" : "",
      },
      {
        label: "Cameras with Repeated Disconnections",
        value: String(repeatedDisconnects),
        tone: repeatedDisconnects ? "r" : "",
      },
      {
        label: "Cameras with Consecutive Downtime",
        value: String(consecutiveDowntime),
        tone: consecutiveDowntime ? "r" : "",
      },
    ];

    const rawIntradaySeries = dataset.slots.map((slotLabel, k) => {
      const [a, b] = countAtSlot(availableCameras, selectedDate, k);
      const hasAny = a + b > 0;
      return {
        slot: slotLabel,
        Active: hasAny ? a : null,
        Inactive: hasAny ? b : null,
      };
    });
    const firstActiveIdx = rawIntradaySeries.findIndex(
      (pt) => pt.Active !== null
    );
    let lastActiveIdx = -1;
    for (let i = rawIntradaySeries.length - 1; i >= 0; i--) {
      if (rawIntradaySeries[i].Active !== null) {
        lastActiveIdx = i;
        break;
      }
    }
    const intradaySeries =
      firstActiveIdx >= 0 && lastActiveIdx >= firstActiveIdx
        ? rawIntradaySeries.slice(firstActiveIdx, lastActiveIdx + 1)
        : rawIntradaySeries;

    const dailySeries = dataset.dates.map((d) => {
      if (!hasReadingsOnDate(dataset, d)) {
        return { day: d.slice(0, 2), fullDate: d, uptime: null };
      }
      const [p, q] = countAtSlot(
        availableCameras,
        d,
        lastSlotForDate(availableCameras, d)
      );
      return { day: d.slice(0, 2), fullDate: d, uptime: pct(p, q) };
    });

    const filteredProjects = [...projectStats].sort(
      (x, y) =>
        y.b / (y.a + y.b || 1) - x.b / (x.a + x.b || 1) ||
        x.p.sno - y.p.sno
    );

    return {
      activeCount,
      inactiveCount,
      availProjects,
      uptimePct,
      cameraInfos,
      neverActiveCount,
      okProjectsCount: okProjects.length,
      zeroProjectsCount: zeroProjects.length,
      ptzCount,
      bulletCount,
      activePtz,
      activeBullet,
      insights,
      intradaySeries,
      dailySeries,
      filteredProjects,
    };
  }, [availableCameras, dataset, projectsGrouped, selectedDate, selectedSlot]);

  const availProjectNames = useMemo(
    () => Array.from(new Set(availableCameras.map((c) => c.project))),
    [availableCameras]
  );

  const allProjectNames = useMemo(
    () => Array.from(new Set(dataset.cameras.map((c) => c.project))),
    [dataset]
  );

  const filteredAttentionRows = useMemo(() => {
    const q = attnQuery.trim().toLowerCase();
    return dashData.cameraInfos
      .filter(
        (x) =>
          (attnProject === "all" || x.c.project === attnProject) &&
          (attnType === "all" || cameraType(x.c.name) === attnType) &&
          (attnStatus === "all" || x.now === attnStatus) &&
          (attnPattern === "all" || x.pat === attnPattern) &&
          (!q || `${x.c.project} ${x.c.name}`.toLowerCase().includes(q))
      )
      .sort(
        (x, y) =>
          Number(y.now === "I") - Number(x.now === "I") ||
          y.dn - x.dn ||
          x.c.sno - y.c.sno
      );
  }, [
    attnPattern,
    attnProject,
    attnQuery,
    attnStatus,
    attnType,
    dashData.cameraInfos,
  ]);

  // Detailed Report computed rows & CSV
  const reportData = useMemo(() => {
    const q = repQuery.trim().toLowerCase();
    const ds = dataset.dates;
    const dw = ds.filter((d) => hasReadingsOnDate(dataset, d));
    const L = lastSlotForDate(availableCameras, selectedDate);
    const expandedHasReadings = detailExpandedDate
      ? hasReadingsOnDate(dataset, detailExpandedDate)
      : false;
    const SL = detailExpandedDate
      ? dataset.slots
          .map((_, k) => k)
          .filter((k) =>
            dataset.cameras.some((c) => ch0(c, detailExpandedDate, k) !== "-")
          )
      : [];
    const stat = (c: CctvReportCamera) =>
      L >= 0 ? ch0(c, selectedDate, L) : "-";

    const slotCounts = SL.map((k) =>
      detailExpandedDate && expandedHasReadings
        ? countAtSlot(availableCameras, detailExpandedDate, k)
        : ([0, 0] as [number, number])
    );
    const dayCounts = ds.map((d) =>
      hasReadingsOnDate(dataset, d)
        ? countAtSlot(availableCameras, d, lastSlotForDate(availableCameras, d))
        : ([0, 0] as [number, number])
    );

    const parsedRows = dataset.cameras
      .filter((c) => {
        if (repProject !== "all" && c.project !== repProject) return false;
        if (repAvail !== "all" && c.avail !== repAvail) return false;
        if (repType !== "all") {
          if (c.avail !== "Available" || cameraType(c.name) !== repType)
            return false;
        }
        if (q && !`${c.project} ${c.name}`.toLowerCase().includes(q))
          return false;
        if (repStatus === "NA") return c.avail !== "Available";
        if (repStatus === "A") return stat(c) === "A";
        if (repStatus === "I") return stat(c) === "I";
        return true;
      })
      .map((c) => {
        const na = c.avail !== "Available";
        const st = dw.map((d) => dayStatus(c, d));
        const m = st.length;
        const ia = st.filter((x) => x === "I").length;
        let cd = 0;
        for (let k = m - 1; k >= 0 && st[k] === "I"; k--) cd++;
        const ff =
          !na &&
          (ia >= 3 || dw.some((d) => countTransitions(c.log[d] || "") >= 3));
        const up = na || !m ? "" : `${Math.round(((m - ia) / m) * 100)}%`;
        return { c, na, st, m, ia, cd, ff, up };
      })
      .filter((row) => {
        if (repFreqFail === "all") return true;
        if (row.na) return false;
        return repFreqFail === "Yes" ? row.ff : !row.ff;
      });

    return { ds, SL, rows: parsedRows.map((r) => r.c), parsedRows, slotCounts, dayCounts };
  }, [
    availableCameras,
    dataset,
    detailExpandedDate,
    repAvail,
    repFreqFail,
    repProject,
    repQuery,
    repStatus,
    repType,
    selectedDate,
  ]);

  function downloadCsvRows(rows: (string | number)[][], filename: string) {
    const csvText = rows
      .map((r) =>
        r.map((x) => `"${String(x ?? "").replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");
    const blob = new Blob([csvText], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportReportCsv() {
    const { ds, SL, parsedRows } = reportData;
    const NM: Record<string, string> = { A: "Active", I: "Inactive" };
    const G1 = ["S.No", "Project Name", "Camera Availability", "Camera Name"];
    const G3 = [
      "Latest Status",
      "Monitored Days",
      "Total Days Inactive",
      "Consecutive Days Inactive",
      "Uptime %",
      "Frequent Failure",
    ];
    const dayHeaders: string[] = [];
    for (const d of ds) {
      dayHeaders.push(d);
      if (detailExpandedDate === d) {
        for (const k of SL) {
          dayHeaders.push(`${d} ${dataset.slots[k]}`);
        }
      }
    }
    const header = [...G1, ...G3, ...dayHeaders];
    const csvRows: (string | number)[][] = [header];

    for (const item of parsedRows) {
      const { c, na, st, m, ia, cd, ff, up } = item;
      const dayCells: (string | number)[] = [];
      for (const d of ds) {
        dayCells.push(
          na
            ? "Not Available"
            : hasReadingsOnDate(dataset, d)
              ? NM[dayStatus(c, d)] || ""
              : ""
        );
        if (detailExpandedDate === d) {
          for (const k of SL) {
            dayCells.push(NM[ch0(c, d, k)] || "");
          }
        }
      }
      csvRows.push([
        c.sno,
        c.project,
        c.avail,
        c.name,
        na ? "NA" : NM[st[m - 1]] || "",
        na ? "NA" : m,
        na ? "NA" : ia,
        na ? "NA" : cd,
        na ? "NA" : up,
        na ? "NA" : ff ? "Yes" : "No",
        ...dayCells,
      ]);
    }

    downloadCsvRows(
      csvRows,
      detailExpandedDate
        ? `CCTV_report_${detailExpandedDate}.csv`
        : "CCTV_report_day_wise.csv"
    );
  }

  function exportCameraStatusCsv() {
    const header = [
      "#",
      "Project",
      "Camera",
      "Type",
      "Status",
      "Down since",
      "Total down time",
      "Uptime (day)",
      "Consecutive days down",
      "Pattern",
    ];
    const csvRows: (string | number)[][] = [
      header,
      ...filteredAttentionRows.map((x, idx) => [
        idx + 1,
        x.c.project,
        x.c.name,
        cameraType(x.c.name),
        x.now === "A" ? "Active" : x.now === "I" ? "Inactive" : "No reading",
        x.now === "I" ? dataset.slots[x.st] : "None",
        fmtHalfHourMinutes(x.dn),
        fmtPct(x.up),
        x.days,
        x.pat,
      ]),
    ];
    downloadCsvRows(csvRows, `Camera_wise_status_${selectedDate}.csv`);
  }

  function exportProjectStatusCsv() {
    const header = [
      "S.No",
      "Project",
      "Cameras Available",
      "Active Now",
      "Inactive Now",
      "Availability",
      "Status",
    ];
    const csvRows: (string | number)[][] = [
      header,
      ...dashData.filteredProjects.map((x, idx) => {
        const n = x.a + x.b;
        const statusLabel = !n
          ? "No reading"
          : !x.b
            ? "All online"
            : !x.a
              ? "All down"
              : "Partly down";
        return [
          idx + 1,
          x.p.name,
          x.p.cs.length,
          x.a,
          x.b,
          fmtPct(pct(x.a, x.b)),
          statusLabel,
        ];
      }),
    ];
    downloadCsvRows(csvRows, `Project_wise_status_${selectedDate}.csv`);
  }

  const doughnutData = [
    { name: "Active", value: dashData.activeCount, color: G },
    { name: "Inactive", value: dashData.inactiveCount, color: R },
  ];

  const toggleDetailDate = (d: string) => {
    if (!hasReadingsOnDate(dataset, d)) return;
    setDetailExpandedDate((prev) => (prev === d ? null : d));
  };

  const reportTableCard = (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm lg:col-span-12">
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-200 bg-white px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-[14px] font-bold text-[#8B1E3F]">
            Detailed Report
          </h3>
          {detailExpandedDate && (
            <button
              type="button"
              onClick={() => setDetailExpandedDate(null)}
              className="inline-flex items-center gap-1 rounded-full border border-[#E9B8C6] bg-[#FDF2F4] px-2.5 py-0.5 text-[11px] font-semibold text-[#8B1E3F] transition hover:bg-[#FCE7EC]"
              title="Collapse time intervals back to day-wise view"
            >
              <Clock className="h-3 w-3" />
              {detailExpandedDate} Intervals
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
          <select
            aria-label="Filter Detailed Report by Project"
            value={repProject}
            onChange={(e) => setRepProject(e.target.value)}
            className="max-w-[190px] rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-[#8B1E3F]"
          >
            <option value="all">All Projects</option>
            {allProjectNames.map((proj) => (
              <option key={proj} value={proj}>
                {proj}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter Detailed Report by Availability"
            value={repAvail}
            onChange={(e) =>
              setRepAvail(
                e.target.value as "all" | "Available" | "Not Available"
              )
            }
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-[#8B1E3F]"
          >
            <option value="all">All Availability</option>
            <option value="Available">Available</option>
            <option value="Not Available">Not Available</option>
          </select>

          <select
            aria-label="Filter Detailed Report by Type"
            value={repType}
            onChange={(e) =>
              setRepType(e.target.value as "all" | "PTZ" | "Bullet")
            }
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-[#8B1E3F]"
          >
            <option value="all">All Types</option>
            <option value="PTZ">PTZ</option>
            <option value="Bullet">Bullet</option>
          </select>

          <select
            aria-label="Filter Detailed Report by Status"
            value={repStatus}
            onChange={(e) =>
              setRepStatus(e.target.value as "all" | "A" | "I" | "NA")
            }
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-[#8B1E3F]"
          >
            <option value="all">All Statuses</option>
            <option value="A">Active</option>
            <option value="I">Inactive</option>
            <option value="NA">Not available</option>
          </select>

          <select
            aria-label="Filter Detailed Report by Frequent Failure"
            value={repFreqFail}
            onChange={(e) =>
              setRepFreqFail(e.target.value as "all" | "Yes" | "No")
            }
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-[#8B1E3F]"
          >
            <option value="all">All Failures</option>
            <option value="Yes">Frequent Failure: Yes</option>
            <option value="No">Frequent Failure: No</option>
          </select>

          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              value={repQuery}
              onChange={(e) => setRepQuery(e.target.value)}
              placeholder="Search project or camera"
              className="rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-700 outline-none placeholder:text-slate-400 focus:border-[#8B1E3F]"
            />
          </div>

          <button
            type="button"
            onClick={exportReportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#8B1E3F] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#731734]"
          >
            <Download className="h-3.5 w-3.5" />
            Export
          </button>
        </div>
      </div>

      <div className="max-h-[70vh] overflow-auto">
        <table className="w-full border-collapse text-center text-[13.5px]">
          <thead>
            <tr>
              {[
                "S.No",
                "Project Name",
                "Camera Availability",
                "Camera Name",
                "Latest Status",
                "Monitored Days",
                "Total Days Inactive",
                "Consecutive Days Inactive",
                "Uptime %",
                "Frequent Failure",
              ].map((h, i) => (
                <th
                  key={`${h}-${i}`}
                  className="sticky top-0 z-10 h-11 whitespace-nowrap border-r border-slate-200 bg-white px-3.5 text-xs font-bold uppercase tracking-wider text-[#8B1E3F] shadow-[inset_0_-2px_0_#8B1E3F]"
                >
                  {h}
                </th>
              ))}
              {reportData.ds.flatMap((d) => {
                const clickable = hasReadingsOnDate(dataset, d);
                const isExpanded = detailExpandedDate === d;
                const dateTh = (
                  <th
                    key={`d-${d}`}
                    onClick={clickable ? () => toggleDetailDate(d) : undefined}
                    title={
                      clickable
                        ? isExpanded
                          ? `Hide half-hourly intervals for ${d}`
                          : `Click to view half-hourly intervals for ${d}`
                        : "No readings recorded"
                    }
                    className={cn(
                      "sticky top-0 z-10 h-11 whitespace-nowrap border-r border-slate-200 px-3.5 text-xs font-bold uppercase tracking-wider shadow-[inset_0_-2px_0_#8B1E3F] transition-colors last:border-r-0",
                      isExpanded
                        ? "bg-[#8B1E3F] text-white shadow-[inset_0_-2px_0_#6B142E]"
                        : "bg-white text-[#8B1E3F]",
                      clickable &&
                        (isExpanded
                          ? "cursor-pointer select-none hover:bg-[#731734]"
                          : "cursor-pointer select-none hover:bg-[#FDF2F4]")
                    )}
                  >
                    <span className="inline-flex items-center gap-1">
                      <span>{d}</span>
                      {clickable &&
                        (isExpanded ? (
                          <ChevronDown className="h-3.5 w-3.5 shrink-0" />
                        ) : (
                          <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-75" />
                        ))}
                    </span>
                  </th>
                );
                if (!isExpanded) return [dateTh];
                return [
                  dateTh,
                  ...reportData.SL.map((k, slotOrder) => (
                    <th
                      key={`s-${d}-${k}`}
                      title={`${d} · ${dataset.slots[k]}`}
                      className={cn(
                        "sticky top-0 z-10 h-11 whitespace-nowrap border-r border-[#F3D5DE] bg-[#FDF2F4] px-3 text-[11.5px] font-bold uppercase tracking-wide text-[#8B1E3F] shadow-[inset_0_-2px_0_#8B1E3F]",
                        slotOrder === 0 && "border-l-2 border-l-[#8B1E3F]/50"
                      )}
                    >
                      {dataset.slots[k]}
                    </th>
                  )),
                ];
              })}
            </tr>
          </thead>
          <tbody>
            {reportData.parsedRows.map(
              ({ c, na, st, m, ia, cd, ff, up }, idx) => (
                <tr
                  key={`${c.sno}-${c.name}-${idx}`}
                  className="border-b border-slate-200/80 text-slate-700 odd:bg-white even:bg-[#F8FAFC] hover:bg-[#F1F5F9] [&_td]:border-r [&_td]:border-slate-200/70 [&_td:last-child]:border-r-0"
                >
                  <td className="whitespace-nowrap px-3.5 py-3 text-slate-600">
                    {c.sno}
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-3 text-left text-slate-700">
                    {c.project}
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-3 text-slate-600">
                    {c.avail}
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-3 text-left font-medium text-slate-800">
                    {c.name}
                  </td>
                  {na ? (
                    <td className="whitespace-nowrap px-3.5 py-3 text-slate-400">
                      NA
                    </td>
                  ) : (
                    <StatusCell val={st[m - 1] || "-"} />
                  )}
                  <td
                    className={cn(
                      "whitespace-nowrap px-3.5 py-3",
                      na && "text-slate-400"
                    )}
                  >
                    {na ? "NA" : m}
                  </td>
                  <td
                    className={cn(
                      "whitespace-nowrap px-3.5 py-3",
                      na ? "text-slate-400" : ia > 0 && "font-medium text-[#DC2626]"
                    )}
                  >
                    {na ? "NA" : ia}
                  </td>
                  <td
                    className={cn(
                      "whitespace-nowrap px-3.5 py-3",
                      na ? "text-slate-400" : cd > 0 && "font-medium text-[#DC2626]"
                    )}
                  >
                    {na ? "NA" : cd}
                  </td>
                  <td
                    className={cn(
                      "whitespace-nowrap px-3.5 py-3",
                      na ? "text-slate-400" : "font-semibold text-slate-800"
                    )}
                  >
                    {na ? "NA" : up}
                  </td>
                  <td
                    className={cn(
                      "whitespace-nowrap px-3.5 py-3",
                      na
                        ? "text-slate-400"
                        : ff && "font-semibold text-[#B45309]"
                    )}
                  >
                    {na ? "NA" : ff ? "Yes" : "No"}
                  </td>
                  {reportData.ds.flatMap((d) => {
                    const clickable = hasReadingsOnDate(dataset, d);
                    const isExpanded = detailExpandedDate === d;
                    const dayCell = na ? (
                      <td
                        key={d}
                        onClick={
                          clickable ? () => toggleDetailDate(d) : undefined
                        }
                        className={cn(
                          "whitespace-nowrap px-3.5 py-3 text-slate-400",
                          clickable && "cursor-pointer",
                          isExpanded && "bg-[#FDF2F4]/60"
                        )}
                      >
                        NA
                      </td>
                    ) : clickable ? (
                      <StatusCell
                        key={d}
                        val={dayStatus(c, d)}
                        onClick={() => toggleDetailDate(d)}
                        title={
                          isExpanded
                            ? `Hide half-hourly intervals for ${d}`
                            : `Click to view half-hourly intervals for ${d}`
                        }
                        className={cn(
                          "cursor-pointer hover:underline",
                          isExpanded && "bg-[#FDF2F4]/60"
                        )}
                      />
                    ) : (
                      <td
                        key={d}
                        className="whitespace-nowrap px-3.5 py-3 text-slate-300"
                      >
                        –
                      </td>
                    );

                    if (!isExpanded) return [dayCell];
                    return [
                      dayCell,
                      ...reportData.SL.map((k, slotOrder) => (
                        <StatusCell
                          key={`${d}-${k}`}
                          val={ch0(c, d, k)}
                          className={
                            slotOrder === 0
                              ? "border-l-2 border-l-[#8B1E3F]/40"
                              : undefined
                          }
                        />
                      )),
                    ];
                  })}
                </tr>
              )
            )}
          </tbody>
          <tfoot>
            {(["Active", "Inactive", "Uptime %"] as const).map(
              (label, j) => {
                const bottomPx = (2 - j) * 34;
                const fmtMetric = (arr: [number, number][]) =>
                  arr.map((x) =>
                    x[0] + x[1] === 0
                      ? ""
                      : j < 2
                        ? String(x[j])
                        : `${pct(x[0], x[1])}%`
                  );
                const formattedDayCounts = fmtMetric(reportData.dayCounts);
                const formattedSlotCounts = fmtMetric(reportData.slotCounts);
                return (
                  <tr
                    key={label}
                    className="font-bold text-slate-900 [&_td]:border-r [&_td]:border-[#D5E6FA] [&_td:last-child]:border-r-0"
                  >
                    <td
                      colSpan={10}
                      style={{ bottom: bottomPx }}
                      className="sticky z-10 h-[34px] whitespace-nowrap bg-[#EBF4FF] px-3.5 text-right text-slate-900 shadow-[inset_0_1px_0_#cbd5e1]"
                    >
                      {label}
                    </td>
                    {reportData.ds.flatMap((d, idx) => {
                      const isExpanded = detailExpandedDate === d;
                      const dayTd = (
                        <td
                          key={`d-${idx}`}
                          style={{ bottom: bottomPx }}
                          className={cn(
                            "sticky z-10 h-[34px] px-3.5 text-slate-900 shadow-[inset_0_1px_0_#cbd5e1]",
                            isExpanded ? "bg-[#DCEBFE]" : "bg-[#EBF4FF]"
                          )}
                        >
                          {formattedDayCounts[idx]}
                        </td>
                      );
                      if (!isExpanded) return [dayTd];
                      return [
                        dayTd,
                        ...formattedSlotCounts.map((val, sIdx) => (
                          <td
                            key={`s-${d}-${sIdx}`}
                            style={{ bottom: bottomPx }}
                            className={cn(
                              "sticky z-10 h-[34px] bg-[#E3EFFC] px-3 text-slate-900 shadow-[inset_0_1px_0_#cbd5e1]",
                              sIdx === 0 && "border-l-2 border-l-[#8B1E3F]/40"
                            )}
                          >
                            {val}
                          </td>
                        )),
                      ];
                    })}
                  </tr>
                );
              }
            )}
          </tfoot>
        </table>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col gap-3.5 pb-6 text-[13px] text-slate-700">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-sm">
        <h2 className="mr-1.5 text-[16px] font-bold text-[#8B1E3F]">
          CCTV Report
        </h2>

        <span className="flex-1" />

        <select
          title="Date"
          aria-label="Date"
          value={selectedDate}
          onChange={(e) => handleDateChange(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-[#8B1E3F]"
        >
          {dataset.dates.map((d) => (
            <option key={d} value={d}>
              {d}
              {d === todayLabel
                ? " (today)"
                : isFutureDate(d) && !hasReadingsOnDate(dataset, d)
                  ? " (upcoming)"
                  : ""}
            </option>
          ))}
        </select>

        <select
          title="Snapshot time"
          aria-label="Snapshot time"
          value={selectedSlot}
          onChange={(e) => setSelectedSlot(Number(e.target.value))}
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-[#8B1E3F]"
        >
          {dataset.slots.map((slotLabel, k) => {
            const [a, b] = countAtSlot(availableCameras, selectedDate, k);
            return (
              <option key={slotLabel} value={k}>
                As of {slotLabel}
                {a + b > 0 ? "" : " (no data)"}
              </option>
            );
          })}
        </select>

        <label className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-600 select-none">
          <input
            type="checkbox"
            checked={useMock}
            onChange={(e) => handleMockToggle(e.target.checked)}
            className="h-3.5 w-3.5 accent-[#8B1E3F]"
          />
          Mock data
        </label>
      </div>

      {!dateHasReadings ? (
        <div className="rounded-xl border border-slate-200 bg-white px-5 py-12 text-center text-slate-500 shadow-sm">
          <p className="font-semibold text-slate-800">
            No readings for {selectedDate} yet
          </p>
          <p className="mt-1 text-xs">
            {isFutureDate(selectedDate) ? "This is an upcoming date. " : ""}
            Readings appear here once the status feed posts them.
          </p>
        </div>
      ) : (
        <>
            {/* 5 KPI Stat Cards */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <CctvStatCard
                title="Total Projects"
                value={projectsGrouped.length}
                icon={<Building2 className="h-4 w-4" />}
                cardClass="border-slate-200 border-l-4 border-l-[#8B1E3F] bg-gradient-to-br from-white via-[#FDF8F9] to-[#F8EBEF]"
                titleTone="text-[#8B1E3F]"
                iconTone="bg-[#8B1E3F]/10 text-[#8B1E3F]"
                valueTone="text-slate-900"
                legend={[
                  {
                    label: "With Cameras",
                    value: dashData.availProjects.length,
                    color: G,
                  },
                  {
                    label: "Without",
                    value:
                      projectsGrouped.length - dashData.availProjects.length,
                    color: "#94a3b8",
                  },
                ]}
              />

              <CctvStatCard
                title="Total Cameras"
                value={availableCameras.length}
                icon={<Video className="h-4 w-4" />}
                cardClass="border-slate-200 border-l-4 border-l-amber-600 bg-gradient-to-br from-white via-amber-50/40 to-amber-50"
                titleTone="text-amber-800"
                iconTone="bg-amber-500/15 text-amber-700"
                valueTone="text-slate-900"
                legend={[
                  { label: "PTZ", value: dashData.ptzCount, color: MR },
                  {
                    label: "Bullet",
                    value: dashData.bulletCount,
                    color: "#d97706",
                  },
                  {
                    label: "Projects",
                    value: dashData.availProjects.length,
                    color: "#64748b",
                  },
                ]}
              />

              <CctvStatCard
                title="Total Active"
                value={dashData.activeCount}
                icon={<CheckCircle2 className="h-4 w-4" />}
                cardClass="border-emerald-200 border-l-4 border-l-[#16a34a] bg-gradient-to-br from-white via-emerald-50/60 to-emerald-100/70"
                titleTone="text-emerald-800"
                iconTone="bg-emerald-500/15 text-[#16a34a]"
                valueTone="text-[#15803d]"
                legend={[
                  {
                    label: "Share",
                    value: fmtPct(dashData.uptimePct),
                    color: G,
                  },
                  { label: "PTZ", value: dashData.activePtz, color: "#2563eb" },
                  {
                    label: "Bullet",
                    value: dashData.activeBullet,
                    color: "#15803d",
                  },
                ]}
              />

              <CctvStatCard
                title="Total Inactive"
                value={dashData.inactiveCount}
                icon={<VideoOff className="h-4 w-4" />}
                cardClass="border-red-200 border-l-4 border-l-[#dc2626] bg-gradient-to-br from-white via-red-50/60 to-red-100/70"
                titleTone="text-red-800"
                iconTone="bg-red-500/15 text-[#dc2626]"
                valueTone="text-[#b91c1c]"
                legend={[
                  {
                    label: "All-day Down",
                    value: dashData.neverActiveCount,
                    color: R,
                  },
                  {
                    label: "Intermittent",
                    value: Math.max(
                      0,
                      dashData.inactiveCount - dashData.neverActiveCount
                    ),
                    color: "#d97706",
                  },
                ]}
              />

              <CctvStatCard
                title="Network Uptime"
                value={fmtPct(dashData.uptimePct)}
                icon={<Activity className="h-4 w-4" />}
                cardClass="border-slate-200 border-l-4 border-l-[#8B1E3F] bg-gradient-to-br from-white via-slate-50 to-rose-50/70"
                titleTone="text-[#8B1E3F]"
                iconTone="bg-[#8B1E3F]/10 text-[#8B1E3F]"
                valueTone="text-[#8B1E3F]"
                legend={[
                  {
                    label: "All Online",
                    value: dashData.okProjectsCount,
                    color: G,
                  },
                  {
                    label: "All Down",
                    value: dashData.zeroProjectsCount,
                    color: R,
                  },
                  {
                    label: "As of",
                    value: dataset.slots[selectedSlot],
                    color: "#64748b",
                  },
                ]}
              />
            </div>

            {/* Charts Grid */}
            <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-12">
              {/* Doughnut */}
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm lg:col-span-4">
                <div className="border-b border-slate-200 bg-white px-4 py-2.5">
                  <h3 className="text-[13.5px] font-bold text-[#8B1E3F]">
                    Camera status
                  </h3>
                </div>
                <div className="p-3.5">
                  <div className="h-[260px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={doughnutData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius="62%"
                          outerRadius="86%"
                          paddingAngle={2}
                          strokeWidth={2}
                        >
                          {doughnutData.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            fontSize: 12,
                            borderRadius: 8,
                            borderColor: "#e2e8f0",
                          }}
                        />
                        <Legend
                          verticalAlign="top"
                          height={28}
                          iconType="square"
                          iconSize={10}
                          wrapperStyle={{ fontSize: 11 }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Intraday trend */}
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm lg:col-span-8">
                <div className="border-b border-slate-200 bg-white px-4 py-2.5">
                  <h3 className="text-[13.5px] font-bold text-[#8B1E3F]">
                    Status Trend
                  </h3>
                </div>
                <div className="p-3.5">
                  <div className="h-[260px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={dashData.intradaySeries}
                        margin={{ top: 10, right: 18, left: -10, bottom: 4 }}
                      >
                        <defs>
                          <linearGradient
                            id="cctvActiveTrendFill"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop offset="5%" stopColor={G} stopOpacity={0.28} />
                            <stop offset="95%" stopColor={G} stopOpacity={0.03} />
                          </linearGradient>
                          <linearGradient
                            id="cctvInactiveTrendFill"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop offset="5%" stopColor={R} stopOpacity={0.24} />
                            <stop offset="95%" stopColor={R} stopOpacity={0.03} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid
                          strokeDasharray="3 3"
                          vertical={false}
                          stroke="#f1f5f9"
                        />
                        <XAxis
                          dataKey="slot"
                          tick={{ fontSize: 10.5, fill: "#64748b" }}
                          interval={
                            dashData.intradaySeries.length > 14 ? 1 : 0
                          }
                          tickMargin={6}
                          tickLine={false}
                          axisLine={{ stroke: "#e2e8f0" }}
                        />
                        <YAxis
                          allowDecimals={false}
                          domain={[
                            0,
                            (dataMax: number) =>
                              dataMax > 0 ? Math.ceil(dataMax * 1.12) : 10,
                          ]}
                          tick={{ fontSize: 10.5, fill: "#64748b" }}
                          tickLine={false}
                          axisLine={false}
                        />
                        <Tooltip
                          contentStyle={{
                            fontSize: 12,
                            borderRadius: 8,
                            borderColor: "#e2e8f0",
                          }}
                          formatter={(value, name) => [
                            `${value} cameras`,
                            name,
                          ]}
                        />
                        <Legend
                          verticalAlign="top"
                          height={28}
                          iconType="square"
                          iconSize={10}
                          wrapperStyle={{ fontSize: 11 }}
                        />
                        <Area
                          type="monotone"
                          dataKey="Active"
                          stroke={G}
                          fill="url(#cctvActiveTrendFill)"
                          strokeWidth={2.25}
                          dot={{ r: 2.5, fill: G, strokeWidth: 0 }}
                          activeDot={{ r: 4.5, fill: G, stroke: "#fff", strokeWidth: 1.5 }}
                          connectNulls={false}
                        />
                        <Area
                          type="monotone"
                          dataKey="Inactive"
                          stroke={R}
                          fill="url(#cctvInactiveTrendFill)"
                          strokeWidth={2.25}
                          dot={{ r: 2.5, fill: R, strokeWidth: 0 }}
                          activeDot={{ r: 4.5, fill: R, stroke: "#fff", strokeWidth: 1.5 }}
                          connectNulls={false}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Daily uptime across the month */}
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm lg:col-span-7">
                <div className="border-b border-slate-200 bg-white px-4 py-2.5">
                  <h3 className="text-[13.5px] font-bold text-[#8B1E3F]">
                    Daily Status
                  </h3>
                </div>
                <div className="p-3.5">
                  <div className="h-[260px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={dashData.dailySeries}
                        margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          vertical={false}
                          stroke="#f1f5f9"
                        />
                        <XAxis
                          dataKey="day"
                          tick={{ fontSize: 10.5, fill: "#64748b" }}
                          tickLine={false}
                          axisLine={{ stroke: "#e2e8f0" }}
                        />
                        <YAxis
                          domain={[0, 100]}
                          tickFormatter={(v) => `${v}%`}
                          tick={{ fontSize: 10.5, fill: "#64748b" }}
                          tickLine={false}
                          axisLine={false}
                        />
                        <Tooltip
                          formatter={(value: unknown) =>
                            value == null ? ["No data", "Uptime"] : [`${value}%`, "Uptime"]
                          }
                          labelFormatter={(_, payload) =>
                            payload?.[0]?.payload?.fullDate || ""
                          }
                          contentStyle={{
                            fontSize: 12,
                            borderRadius: 8,
                            borderColor: "#e2e8f0",
                          }}
                        />
                        <Bar dataKey="uptime" radius={[3, 3, 0, 0]}>
                          {dashData.dailySeries.map((entry) => (
                            <Cell
                              key={entry.fullDate}
                              fill={
                                entry.fullDate === selectedDate ? MR : "#e2c6ce"
                              }
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Insights */}
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm lg:col-span-5">
                <div className="border-b border-slate-200 bg-white px-4 py-2.5">
                  <h3 className="text-[13.5px] font-bold text-[#8B1E3F]">
                    Insights
                  </h3>
                </div>
                <div className="p-4">
                  <ul className="divide-y divide-slate-100">
                    {dashData.insights.map((item) => (
                      <li
                        key={item.label}
                        className="flex items-center justify-between gap-2.5 py-2.5 leading-snug text-slate-700 first:pt-0 last:pb-0"
                      >
                        <span>{item.label}</span>
                        <b
                          className={cn(
                            "text-[15px] font-bold tabular-nums",
                            item.tone === "g"
                              ? "text-[#15803d]"
                              : item.tone === "r"
                                ? "text-[#b91c1c]"
                                : "text-[#8B1E3F]"
                          )}
                        >
                          {item.value}
                        </b>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Project wise Status */}
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm lg:col-span-12">
                <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-3">
                  <h3 className="text-[14px] font-bold text-[#8B1E3F]">
                    Project wise Status
                  </h3>
                  <button
                    type="button"
                    onClick={exportProjectStatusCsv}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#8B1E3F] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#731734]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export
                  </button>
                </div>
                <div className="p-0">
                  {dashData.filteredProjects.length === 0 ? (
                    <div className="py-12 text-center text-sm text-slate-400">
                      No projects in this group.
                    </div>
                  ) : (
                    <div className="max-h-[620px] overflow-auto">
                      <table className="w-full border-collapse text-[13.5px]">
                        <thead>
                          <tr className="bg-white text-center text-xs font-bold uppercase tracking-wider text-[#8B1E3F]">
                            <th className="sticky top-0 z-10 h-11 whitespace-nowrap border-r border-slate-200 bg-white px-4 shadow-[inset_0_-2px_0_#8B1E3F]">
                              S.No
                            </th>
                            <th className="sticky top-0 z-10 h-11 w-full whitespace-nowrap border-r border-slate-200 bg-white px-4 shadow-[inset_0_-2px_0_#8B1E3F]">
                              Project
                            </th>
                            <th className="sticky top-0 z-10 h-11 whitespace-nowrap border-r border-slate-200 bg-white px-6 shadow-[inset_0_-2px_0_#8B1E3F]">
                              Cameras Available
                            </th>
                            <th className="sticky top-0 z-10 h-11 whitespace-nowrap border-r border-slate-200 bg-white px-6 shadow-[inset_0_-2px_0_#8B1E3F]">
                              Active Now
                            </th>
                            <th className="sticky top-0 z-10 h-11 whitespace-nowrap border-r border-slate-200 bg-white px-6 shadow-[inset_0_-2px_0_#8B1E3F]">
                              Inactive Now
                            </th>
                            <th className="sticky top-0 z-10 h-11 whitespace-nowrap border-r border-slate-200 bg-white px-6 shadow-[inset_0_-2px_0_#8B1E3F]">
                              Status
                            </th>
                            <th className="sticky top-0 z-10 h-11 whitespace-nowrap border-r border-slate-200 bg-white px-6 shadow-[inset_0_-2px_0_#8B1E3F]">
                              Availability
                            </th>
                            <th className="sticky top-0 z-10 h-11 whitespace-nowrap bg-white px-6 shadow-[inset_0_-2px_0_#8B1E3F]">
                              Status
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {dashData.filteredProjects.map((x, idx) => {
                            const n = x.a + x.b;
                            const statusClass = !n
                              ? "bg-[#FEF3C7] text-[#B45309]"
                              : !x.b
                                ? "bg-[#DCFCE7] text-[#15803D]"
                                : !x.a
                                  ? "bg-[#FEE2E2] text-[#B91C1C]"
                                  : "bg-[#FEF3C7] text-[#B45309]";
                            const statusLabel = !n
                              ? "No reading"
                              : !x.b
                                ? "All online"
                                : !x.a
                                  ? "All down"
                                  : "Partly down";
                            return (
                              <tr
                                key={x.p.sno}
                                className="border-b border-slate-200/80 text-slate-700 odd:bg-white even:bg-[#F8FAFC] hover:bg-[#F1F5F9] [&_td]:border-r [&_td]:border-slate-200/70 [&_td:last-child]:border-r-0"
                              >
                                <td className="whitespace-nowrap px-4 py-3 text-center text-slate-600">
                                  {idx + 1}
                                </td>
                                <td className="px-4 py-3 text-center font-medium text-slate-800">
                                  {x.p.name}
                                </td>
                                <td className="whitespace-nowrap px-6 py-3 text-center font-medium text-slate-800">
                                  {x.p.cs.length}
                                </td>
                                <td className="whitespace-nowrap px-6 py-3 text-center font-semibold text-[#15803D]">
                                  {x.a}
                                </td>
                                <td
                                  className={cn(
                                    "whitespace-nowrap px-6 py-3 text-center font-semibold",
                                    x.b > 0
                                      ? "text-[#DC2626]"
                                      : "text-slate-400"
                                  )}
                                >
                                  {x.b}
                                </td>
                                <td className="whitespace-nowrap px-6 py-3">
                                  <div className="flex items-center justify-start gap-1">
                                    {[...x.p.cs]
                                      .sort((c1, c2) => {
                                        const rank = (c: CctvReportCamera) => {
                                          const s = ch0(
                                            c,
                                            selectedDate,
                                            selectedSlot
                                          );
                                          return s === "A"
                                            ? 0
                                            : s === "I"
                                              ? 1
                                              : 2;
                                        };
                                        return rank(c1) - rank(c2);
                                      })
                                      .map((c, cIdx) => {
                                        const st = ch0(
                                          c,
                                          selectedDate,
                                          selectedSlot
                                        );
                                        const stLabel =
                                          st === "A"
                                            ? "Active"
                                            : st === "I"
                                              ? "Inactive"
                                              : "No reading";
                                        return (
                                          <span
                                            key={`${c.name}-${cIdx}`}
                                            title={`${c.name} (${stLabel})`}
                                            className={cn(
                                              "inline-block h-6 w-11 rounded-[4px]",
                                              st === "A"
                                                ? "bg-[#16a34a]"
                                                : st === "I"
                                                  ? "bg-[#dc2626]"
                                                  : "bg-slate-200"
                                            )}
                                          />
                                        );
                                      })}
                                  </div>
                                </td>
                                <td className="whitespace-nowrap px-6 py-3 text-center font-semibold text-slate-800">
                                  {fmtPct(pct(x.a, x.b))}
                                </td>
                                <td className="whitespace-nowrap px-6 py-3 text-center">
                                  <span
                                    className={cn(
                                      "inline-block rounded-full px-3 py-0.5 text-xs font-bold uppercase tracking-wide",
                                      statusClass
                                    )}
                                  >
                                    {statusLabel}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                        <tfoot>
                          <tr className="bg-[#EBF4FF] font-bold text-slate-900 [&_td]:border-r [&_td]:border-[#D5E6FA] [&_td:last-child]:border-r-0">
                            <td
                              colSpan={2}
                              className="sticky bottom-0 z-10 bg-[#EBF4FF] px-4 py-3 text-left shadow-[inset_0_1px_0_#cbd5e1]"
                            >
                              Total
                            </td>
                            <td className="sticky bottom-0 z-10 bg-[#EBF4FF] px-6 py-3 text-center shadow-[inset_0_1px_0_#cbd5e1]">
                              {availableCameras.length}
                            </td>
                            <td className="sticky bottom-0 z-10 bg-[#EBF4FF] px-6 py-3 text-center text-[#15803D] shadow-[inset_0_1px_0_#cbd5e1]">
                              {dashData.activeCount}
                            </td>
                            <td className="sticky bottom-0 z-10 bg-[#EBF4FF] px-6 py-3 text-center text-[#DC2626] shadow-[inset_0_1px_0_#cbd5e1]">
                              {dashData.inactiveCount}
                            </td>
                            <td className="sticky bottom-0 z-10 bg-[#EBF4FF] px-6 py-3 text-center shadow-[inset_0_1px_0_#cbd5e1]">
                              –
                            </td>
                            <td className="sticky bottom-0 z-10 bg-[#EBF4FF] px-6 py-3 text-center shadow-[inset_0_1px_0_#cbd5e1]">
                              {fmtPct(dashData.uptimePct)}
                            </td>
                            <td className="sticky bottom-0 z-10 bg-[#EBF4FF] px-6 py-3 text-center shadow-[inset_0_1px_0_#cbd5e1]">
                              –
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  )}
                </div>
              </div>

              {/* Camera wise status table */}
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm lg:col-span-12">
                <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-200 bg-white px-4 py-3">
                  <h3 className="text-[14px] font-bold text-[#8B1E3F]">
                    Camera wise status
                  </h3>

                  <div className="ml-auto flex flex-wrap items-center justify-end gap-2 text-slate-700">
                    <select
                      aria-label="Filter Camera wise status by Project"
                      value={attnProject}
                      onChange={(e) => setAttnProject(e.target.value)}
                      className="max-w-[190px] rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-[#8B1E3F]"
                    >
                      <option value="all">All Projects</option>
                      {availProjectNames.map((proj) => (
                        <option key={proj} value={proj}>
                          {proj}
                        </option>
                      ))}
                    </select>

                    <select
                      aria-label="Filter Camera wise status by Type"
                      value={attnType}
                      onChange={(e) =>
                        setAttnType(e.target.value as "all" | "PTZ" | "Bullet")
                      }
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-[#8B1E3F]"
                    >
                      <option value="all">All Types</option>
                      <option value="PTZ">PTZ</option>
                      <option value="Bullet">Bullet</option>
                    </select>

                    <select
                      aria-label="Filter Camera wise status by Status"
                      value={attnStatus}
                      onChange={(e) =>
                        setAttnStatus(e.target.value as "all" | "I" | "A")
                      }
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-[#8B1E3F]"
                    >
                      <option value="all">All Statuses</option>
                      <option value="I">Inactive</option>
                      <option value="A">Active</option>
                    </select>

                    <select
                      aria-label="Filter Camera wise status by Pattern"
                      value={attnPattern}
                      onChange={(e) => setAttnPattern(e.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-[#8B1E3F]"
                    >
                      <option value="all">All Patterns</option>
                      <option value="Stable">Stable</option>
                      <option value="Recovered">Recovered</option>
                      <option value="Intermittent">Intermittent</option>
                      <option value="Down all day">Down all day</option>
                      <option value="No reading">No reading</option>
                    </select>

                    <div className="relative">
                      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      <input
                        value={attnQuery}
                        onChange={(e) => setAttnQuery(e.target.value)}
                        placeholder="Search project or camera"
                        className="rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-700 outline-none placeholder:text-slate-400 focus:border-[#8B1E3F]"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={exportCameraStatusCsv}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#8B1E3F] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#731734]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Export
                    </button>
                  </div>
                </div>

                <div className="max-h-[62vh] overflow-auto">
                  <table className="w-full border-collapse text-[13.5px]">
                    <thead>
                      <tr>
                        {[
                          "#",
                          "Project",
                          "Camera",
                          "Type",
                          "Status",
                          "Down since",
                          "Total down time",
                          "Uptime (day)",
                          "Consecutive days down",
                          "Pattern",
                        ].map((h) => (
                          <th
                            key={h}
                            className="sticky top-0 h-11 whitespace-nowrap border-r border-slate-200 bg-white px-3.5 text-left text-xs font-bold uppercase tracking-wider text-[#8B1E3F] shadow-[inset_0_-2px_0_#8B1E3F] last:border-r-0"
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {filteredAttentionRows.length === 0 ? (
                        <tr>
                          <td
                            colSpan={10}
                            className="py-10 text-center text-sm text-slate-400"
                          >
                            No cameras match.
                          </td>
                        </tr>
                      ) : (
                        filteredAttentionRows.map((x, idx) => (
                          <tr
                            key={`${x.c.sno}-${x.c.name}-${idx}`}
                            className="border-b border-slate-200/80 text-slate-700 odd:bg-white even:bg-[#F8FAFC] hover:bg-[#F1F5F9] [&_td]:border-r [&_td]:border-slate-200/70 [&_td:last-child]:border-r-0"
                          >
                            <td className="whitespace-nowrap px-3.5 py-3 text-slate-600">
                              {idx + 1}
                            </td>
                            <td className="whitespace-nowrap px-3.5 py-3 text-slate-700">
                              {x.c.project}
                            </td>
                            <td className="whitespace-nowrap px-3.5 py-3 font-medium text-slate-800">
                              {x.c.name}
                            </td>
                            <td className="whitespace-nowrap px-3.5 py-3 text-slate-600">
                              {cameraType(x.c.name)}
                            </td>
                            <td className="whitespace-nowrap px-3.5 py-3">
                              <span
                                className={cn(
                                  "inline-block rounded-full px-3 py-0.5 text-xs font-bold uppercase tracking-wide",
                                  x.now === "A"
                                    ? "bg-[#DCFCE7] text-[#15803D]"
                                    : x.now === "I"
                                      ? "bg-[#FEE2E2] text-[#B91C1C]"
                                      : "bg-[#FEF3C7] text-[#B45309]"
                                )}
                              >
                                {x.now === "A"
                                  ? "Active"
                                  : x.now === "I"
                                    ? "Inactive"
                                    : "No reading"}
                              </span>
                            </td>
                            <td className="whitespace-nowrap px-3.5 py-3 text-slate-600">
                              {x.now === "I" ? dataset.slots[x.st] : "None"}
                            </td>
                            <td className="whitespace-nowrap px-3.5 py-3 text-slate-600">
                              {fmtHalfHourMinutes(x.dn)}
                            </td>
                            <td
                              className={cn(
                                "whitespace-nowrap px-3.5 py-3 font-medium",
                                x.up != null && x.up < 100
                                  ? "text-[#DC2626]"
                                  : "text-slate-800"
                              )}
                            >
                              {fmtPct(x.up)}
                            </td>
                            <td
                              className={cn(
                                "whitespace-nowrap px-3.5 py-3",
                                x.days > 0
                                  ? "font-medium text-[#DC2626]"
                                  : "text-slate-600"
                              )}
                            >
                              {x.days}
                            </td>
                            <td className="whitespace-nowrap px-3.5 py-3 text-slate-700">
                              {x.pat}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Full Report Table on Dashboard */}
              {reportTableCard}
            </div>
        </>
      )}
    </div>
  );
}

function CctvStatCard({
  title,
  value,
  icon,
  cardClass,
  titleTone,
  iconTone,
  valueTone,
  legend,
}: {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  cardClass: string;
  titleTone: string;
  iconTone: string;
  valueTone: string;
  legend: { label: string; value: string | number; color: string }[];
}) {
  return (
    <div
      className={cn(
        "flex flex-col justify-between rounded-xl border p-3.5 shadow-sm transition hover:shadow-md",
        cardClass
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={cn(
            "text-[11px] font-bold uppercase tracking-wide",
            titleTone
          )}
        >
          {title}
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
        <p
          className={cn(
            "text-[28px] font-bold leading-none tabular-nums",
            valueTone
          )}
        >
          {value}
        </p>
        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600">
          {legend.map((item) => (
            <span
              key={item.label}
              className="inline-flex items-center gap-1 whitespace-nowrap"
            >
              <i
                className="inline-block h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              <span>{item.label}:</span>
              <strong className="font-bold tabular-nums text-slate-900">
                {item.value}
              </strong>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function StatusCell({
  val,
  onClick,
  title,
  className,
}: {
  val: string;
  onClick?: () => void;
  title?: string;
  className?: string;
}) {
  if (val === "A") {
    return (
      <td
        onClick={onClick}
        title={title}
        className={cn(
          "whitespace-nowrap px-3.5 py-3 font-semibold text-[#15803D]",
          className
        )}
      >
        Active
      </td>
    );
  }
  if (val === "I") {
    return (
      <td
        onClick={onClick}
        title={title}
        className={cn(
          "whitespace-nowrap px-3.5 py-3 font-semibold text-[#DC2626]",
          className
        )}
      >
        Inactive
      </td>
    );
  }
  return (
    <td
      onClick={onClick}
      title={title}
      className={cn(
        "whitespace-nowrap px-3.5 py-3 text-slate-400",
        className
      )}
    >
      –
    </td>
  );
}

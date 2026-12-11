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
import { Download, Search } from "lucide-react";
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

const G = "#1f9d57";
const R = "#c62828";
const MR = "#9b1b30";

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
  return n ? `${Math.floor(n / 2)}h ${(n % 2) * 30}m` : "–";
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

  const [tab, setTab] = useState<"dash" | "rep">("dash");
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

  // Project-wise cameras filter & view mode
  const [projFilter, setProjFilter] = useState<"all" | "ok" | "part" | "down">(
    "all"
  );
  const [projView, setProjView] = useState<"list" | "time" | "tiles">("list");

  // Needs attention table filters
  const [attnQuery, setAttnQuery] = useState("");
  const [attnStatus, setAttnStatus] = useState<"all" | "I" | "A">("all");

  // Report tab filters
  const [repQuery, setRepQuery] = useState("");
  const [repStatus, setRepStatus] = useState<"all" | "A" | "I" | "NA">("all");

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
    const partialProjects = projectStats.filter((x) => x.a > 0 && x.b > 0);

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

    const intradaySeries = dataset.slots.map((slotLabel, k) => {
      const [a, b] = countAtSlot(availableCameras, selectedDate, k);
      const hasAny = a + b > 0;
      return {
        slot: slotLabel,
        Active: hasAny ? a : null,
        Inactive: hasAny ? b : null,
      };
    });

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

    const filteredProjects = projectStats
      .filter((x) => {
        if (projFilter === "all") return true;
        if (projFilter === "ok") return x.a > 0 && x.b === 0;
        if (projFilter === "down") return x.b > 0 && x.a === 0;
        return x.a > 0 && x.b > 0;
      })
      .sort(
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
      projectStats,
      okProjects,
      zeroProjects,
      partialProjects,
      neverActiveCount,
      insights,
      intradaySeries,
      dailySeries,
      filteredProjects,
    };
  }, [availableCameras, dataset, projFilter, projectsGrouped, selectedDate, selectedSlot]);

  const filteredAttentionRows = useMemo(() => {
    const q = attnQuery.trim().toLowerCase();
    return dashData.cameraInfos
      .filter(
        (x) =>
          (attnStatus === "all" || x.now === attnStatus) &&
          (!q || `${x.c.project} ${x.c.name}`.toLowerCase().includes(q))
      )
      .sort(
        (x, y) =>
          Number(y.now === "I") - Number(x.now === "I") ||
          y.dn - x.dn ||
          x.c.sno - y.c.sno
      );
  }, [attnQuery, attnStatus, dashData.cameraInfos]);

  const activeTimelineSlots = useMemo(
    () =>
      dataset.slots
        .map((_, k) => k)
        .filter((k) =>
          availableCameras.some((c) => ch0(c, selectedDate, k) !== "-")
        ),
    [availableCameras, dataset.slots, selectedDate]
  );

  // Report tab computed rows & CSV
  const reportData = useMemo(() => {
    const q = repQuery.trim().toLowerCase();
    const ds = dataset.dates;
    const dw = ds.filter((d) => hasReadingsOnDate(dataset, d));
    const L = lastSlotForDate(availableCameras, selectedDate);
    const activeSlotIndices = dataset.slots
      .map((_, k) => k)
      .filter((k) =>
        dataset.cameras.some((c) => ds.some((d) => ch0(c, d, k) !== "-"))
      );
    const SL = activeSlotIndices.length
      ? activeSlotIndices
      : dataset.slots.map((_, k) => k);
    const stat = (c: CctvReportCamera) =>
      L >= 0 ? ch0(c, selectedDate, L) : "-";

    const rows = dataset.cameras.filter((c) => {
      if (q && !`${c.project} ${c.name}`.toLowerCase().includes(q)) return false;
      if (repStatus === "all") return true;
      if (repStatus === "NA") return c.avail !== "Available";
      if (repStatus === "A") return stat(c) === "A";
      return stat(c) === "I";
    });

    const slotCounts = SL.map((k) =>
      L >= 0 ? countAtSlot(availableCameras, selectedDate, k) : ([0, 0] as [number, number])
    );
    const dayCounts = ds.map((d) =>
      hasReadingsOnDate(dataset, d)
        ? countAtSlot(availableCameras, d, lastSlotForDate(availableCameras, d))
        : ([0, 0] as [number, number])
    );

    const parsedRows = rows.map((c) => {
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
    });

    return { ds, SL, rows, parsedRows, slotCounts, dayCounts };
  }, [availableCameras, dataset, repQuery, repStatus, selectedDate]);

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
    const header = [
      ...G1,
      ...SL.map((k) => `${selectedDate} ${dataset.slots[k]}`),
      ...ds,
      ...G3,
    ];
    const csvRows: (string | number)[][] = [header];

    for (const item of parsedRows) {
      const { c, na, st, m, ia, cd, ff, up } = item;
      csvRows.push([
        c.sno,
        c.project,
        c.avail,
        c.name,
        ...SL.map((k) => NM[ch0(c, selectedDate, k)] || ""),
        ...ds.map((d) =>
          na
            ? "Not Available"
            : hasReadingsOnDate(dataset, d)
              ? NM[dayStatus(c, d)] || ""
              : ""
        ),
        na ? "Not Available" : NM[st[m - 1]] || "",
        na ? "" : m,
        na ? "" : ia,
        na ? "" : cd,
        up,
        na ? "" : ff ? "Yes" : "No",
      ]);
    }

    const csvText = csvRows
      .map((r) =>
        r.map((x) => `"${String(x ?? "").replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");
    const blob = new Blob([csvText], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `CCTV_report_${selectedDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const doughnutData = [
    { name: "Active", value: dashData.activeCount, color: G },
    { name: "Inactive", value: dashData.inactiveCount, color: R },
  ];

  const reportTableCard = (showHeader: boolean) => (
    <div
      className={cn(
        "overflow-hidden rounded-lg border border-[#ecd8cf] bg-white",
        showHeader && "lg:col-span-12"
      )}
    >
      {showHeader && (
        <h3 className="bg-[#5a1315] px-3.5 py-2 text-[12.5px] font-medium text-white">
          Detailed Report &middot; {selectedDate}
        </h3>
      )}
      <div className="flex flex-wrap items-center gap-2.5 border-b border-[#ecd8cf] bg-[#fdf3ee] px-3 py-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8a6a6c]" />
          <input
            value={repQuery}
            onChange={(e) => setRepQuery(e.target.value)}
            placeholder="Search project or camera"
            className="rounded-md border border-[#ecd8cf] bg-white py-1.5 pl-8 pr-3 text-xs outline-none focus:border-[#9b1b30]"
          />
        </div>
        <select
          value={repStatus}
          onChange={(e) =>
            setRepStatus(e.target.value as "all" | "A" | "I" | "NA")
          }
          className="rounded-md border border-[#ecd8cf] bg-white px-2.5 py-1.5 text-xs font-medium outline-none focus:border-[#9b1b30]"
        >
          <option value="all">All cameras</option>
          <option value="A">Active</option>
          <option value="I">Inactive</option>
          <option value="NA">Not available</option>
        </select>
        <span className="flex-1" />
        <span className="text-xs text-[#8a6a6c]">
          {reportData.rows.length} rows &middot; half-hourly log for{" "}
          {selectedDate}, month view and summary alongside
        </span>
        <button
          type="button"
          onClick={exportReportCsv}
          className="inline-flex items-center gap-1.5 rounded-md bg-[#9b1b30] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#7d1526]"
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV
        </button>
      </div>

      <div className="max-h-[70vh] overflow-auto">
        <table className="w-full border-collapse text-center text-[11.5px]">
          <thead>
            <tr>
              <th
                colSpan={4}
                className="sticky top-0 z-10 h-7 border-l border-white/25 bg-[#9b1b30] px-2.5 font-medium text-white whitespace-nowrap"
              >
                Camera
              </th>
              <th
                colSpan={reportData.SL.length}
                className="sticky top-0 z-10 h-7 border-l border-white/25 bg-[#9b1b30] px-2.5 font-medium text-white whitespace-nowrap"
              >
                {selectedDate} &middot; half-hourly status
              </th>
              <th
                colSpan={reportData.ds.length}
                className="sticky top-0 z-10 h-7 border-l border-white/25 bg-[#9b1b30] px-2.5 font-medium text-white whitespace-nowrap"
              >
                Month view &middot; last status of each day
              </th>
              <th
                colSpan={6}
                className="sticky top-0 z-10 h-7 border-l border-white/25 bg-[#9b1b30] px-2.5 font-medium text-white whitespace-nowrap"
              >
                Month summary
              </th>
            </tr>
            <tr>
              {[
                "S.No",
                "Project Name",
                "Camera Availability",
                "Camera Name",
                ...reportData.SL.map((k) => dataset.slots[k]),
                ...reportData.ds,
                "Latest Status",
                "Monitored Days",
                "Total Days Inactive",
                "Consecutive Days Inactive",
                "Uptime %",
                "Frequent Failure",
              ].map((h, i) => (
                <th
                  key={`${h}-${i}`}
                  className="sticky top-7 z-10 h-7 whitespace-nowrap bg-[#5a1315] px-2.5 font-medium text-white"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {reportData.parsedRows.map(
              ({ c, na, st, m, ia, cd, ff, up }, idx) => (
                <tr
                  key={`${c.sno}-${c.name}-${idx}`}
                  className="border-b border-[#f3e6df] hover:bg-[#fff6f1]"
                >
                  <td className="whitespace-nowrap px-2.5 py-1.5">
                    {c.sno}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-1.5 text-left">
                    {c.project}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-1.5">
                    {c.avail}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-1.5 text-left">
                    {c.name}
                  </td>
                  {reportData.SL.map((k) => (
                    <StatusCell key={k} val={ch0(c, selectedDate, k)} />
                  ))}
                  {reportData.ds.map((d) =>
                    na ? (
                      <td
                        key={d}
                        className="whitespace-nowrap px-2.5 py-1.5 text-[#b9a3a0]"
                      >
                        NA
                      </td>
                    ) : hasReadingsOnDate(dataset, d) ? (
                      <StatusCell key={d} val={dayStatus(c, d)} />
                    ) : (
                      <td
                        key={d}
                        className="whitespace-nowrap px-2.5 py-1.5 text-[#b9a3a0]"
                      >
                        –
                      </td>
                    )
                  )}
                  <StatusCell val={na ? "-" : st[m - 1] || "-"} />
                  <td className="whitespace-nowrap px-2.5 py-1.5">
                    {na ? "" : m}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-1.5">
                    {na ? "" : ia}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-1.5">
                    {na ? "" : cd}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-1.5">
                    {up}
                  </td>
                  <td
                    className={cn(
                      "whitespace-nowrap px-2.5 py-1.5",
                      ff && "bg-[#fff3da] font-semibold text-[#8a5a00]"
                    )}
                  >
                    {na ? "" : ff ? "Yes" : "No"}
                  </td>
                </tr>
              )
            )}
          </tbody>
          <tfoot>
            {(["Active", "Inactive", "Uptime %"] as const).map(
              (label, j) => {
                const bottomPx = (2 - j) * 28;
                const fmtMetric = (arr: [number, number][]) =>
                  arr.map((x) =>
                    x[0] + x[1] === 0
                      ? ""
                      : j < 2
                        ? String(x[j])
                        : `${pct(x[0], x[1])}%`
                  );
                return (
                  <tr key={label} className="font-semibold">
                    <td
                      style={{ bottom: bottomPx }}
                      className="sticky z-10 h-7 bg-[#fbf0ea] px-2.5 shadow-[0_-1px_0_#ecd8cf]"
                    />
                    <td
                      style={{ bottom: bottomPx }}
                      className="sticky z-10 h-7 bg-[#fbf0ea] px-2.5 text-left shadow-[0_-1px_0_#ecd8cf]"
                    >
                      {label}
                    </td>
                    <td
                      style={{ bottom: bottomPx }}
                      className="sticky z-10 h-7 bg-[#fbf0ea] px-2.5 shadow-[0_-1px_0_#ecd8cf]"
                    />
                    <td
                      style={{ bottom: bottomPx }}
                      className="sticky z-10 h-7 bg-[#fbf0ea] px-2.5 shadow-[0_-1px_0_#ecd8cf]"
                    />
                    {fmtMetric(reportData.slotCounts).map((val, idx) => (
                      <td
                        key={`s-${idx}`}
                        style={{ bottom: bottomPx }}
                        className="sticky z-10 h-7 bg-[#fbf0ea] px-2.5 shadow-[0_-1px_0_#ecd8cf]"
                      >
                        {val}
                      </td>
                    ))}
                    {fmtMetric(reportData.dayCounts).map((val, idx) => (
                      <td
                        key={`d-${idx}`}
                        style={{ bottom: bottomPx }}
                        className="sticky z-10 h-7 bg-[#fbf0ea] px-2.5 shadow-[0_-1px_0_#ecd8cf]"
                      >
                        {val}
                      </td>
                    ))}
                    <td
                      colSpan={6}
                      style={{ bottom: bottomPx }}
                      className="sticky z-10 h-7 bg-[#fbf0ea] px-2.5 shadow-[0_-1px_0_#ecd8cf]"
                    />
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
    <div className="flex flex-col gap-3 pb-6 text-[13px] text-[#3b1f22]">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-md border border-[#ecd8cf] bg-[#fdf3ee] px-3 py-2">
        <h2 className="mr-1.5 text-[17px] font-medium text-[#5a1315]">
          CCTV Report
        </h2>

        <div className="flex gap-1 rounded-lg border border-[#ecd8cf] bg-white p-[3px]">
          <button
            type="button"
            onClick={() => setTab("dash")}
            className={cn(
              "rounded-md px-4 py-1.5 text-xs font-semibold transition",
              tab === "dash"
                ? "bg-[#9b1b30] text-white"
                : "text-[#8a6a6c] hover:text-[#5a1315]"
            )}
          >
            Dashboard
          </button>
          <button
            type="button"
            onClick={() => setTab("rep")}
            className={cn(
              "rounded-md px-4 py-1.5 text-xs font-semibold transition",
              tab === "rep"
                ? "bg-[#9b1b30] text-white"
                : "text-[#8a6a6c] hover:text-[#5a1315]"
            )}
          >
            Report
          </button>
        </div>

        <span className="flex-1" />

        <select
          title="Date"
          aria-label="Date"
          value={selectedDate}
          onChange={(e) => handleDateChange(e.target.value)}
          className="rounded-md border border-[#ecd8cf] bg-white px-2.5 py-1.5 text-xs font-medium text-[#3b1f22] outline-none focus:border-[#9b1b30]"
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

        {tab === "dash" && (
          <select
            title="Snapshot time"
            aria-label="Snapshot time"
            value={selectedSlot}
            onChange={(e) => setSelectedSlot(Number(e.target.value))}
            className="rounded-md border border-[#ecd8cf] bg-white px-2.5 py-1.5 text-xs font-medium text-[#3b1f22] outline-none focus:border-[#9b1b30]"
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
        )}

        <label className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#8a6a6c] select-none">
          <input
            type="checkbox"
            checked={useMock}
            onChange={(e) => handleMockToggle(e.target.checked)}
            className="h-3.5 w-3.5 accent-[#9b1b30]"
          />
          Mock data
        </label>
      </div>

      {tab === "dash" ? (
        !dateHasReadings ? (
          <div className="rounded-lg border border-[#ecd8cf] bg-white px-5 py-12 text-center text-[#8a6a6c]">
            <p className="font-semibold text-[#3b1f22]">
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
              <div className="overflow-hidden rounded-lg border border-[#ecd8cf] bg-white">
                <b className="block px-3.5 pt-3 text-[30px] font-semibold leading-[1.1]">
                  {projectsGrouped.length}
                </b>
                <span className="block px-3.5 pb-2.5 pt-0.5 text-[11.5px] text-[#8a6a6c]">
                  {dashData.availProjects.length} with cameras &middot;{" "}
                  {projectsGrouped.length - dashData.availProjects.length}{" "}
                  without
                </span>
                <i className="block bg-[#5a1315] px-3.5 py-1.5 text-xs font-medium not-italic text-white">
                  Total Projects
                </i>
              </div>

              <div className="overflow-hidden rounded-lg border border-[#ecd8cf] bg-white">
                <b className="block px-3.5 pt-3 text-[30px] font-semibold leading-[1.1]">
                  {availableCameras.length}
                </b>
                <span className="block px-3.5 pb-2.5 pt-0.5 text-[11.5px] text-[#8a6a6c]">
                  Installed across {dashData.availProjects.length} projects
                </span>
                <i className="block bg-[#5a1315] px-3.5 py-1.5 text-xs font-medium not-italic text-white">
                  Total Cameras
                </i>
              </div>

              <div className="overflow-hidden rounded-lg border border-[#ecd8cf] bg-white">
                <b className="block px-3.5 pt-3 text-[30px] font-semibold leading-[1.1] text-[#1f9d57]">
                  {dashData.activeCount}
                </b>
                <span className="block px-3.5 pb-2.5 pt-0.5 text-[11.5px] text-[#8a6a6c]">
                  {fmtPct(dashData.uptimePct)} of reporting cameras
                </span>
                <i className="block bg-[#1f9d57] px-3.5 py-1.5 text-xs font-medium not-italic text-white">
                  Total Active
                </i>
              </div>

              <div className="overflow-hidden rounded-lg border border-[#ecd8cf] bg-white">
                <b className="block px-3.5 pt-3 text-[30px] font-semibold leading-[1.1] text-[#c62828]">
                  {dashData.inactiveCount}
                </b>
                <span className="block px-3.5 pb-2.5 pt-0.5 text-[11.5px] text-[#8a6a6c]">
                  {dashData.neverActiveCount} down in every reading so far
                </span>
                <i className="block bg-[#c62828] px-3.5 py-1.5 text-xs font-medium not-italic text-white">
                  Total Inactive
                </i>
              </div>

              <div className="overflow-hidden rounded-lg border border-[#ecd8cf] bg-white">
                <b className="block px-3.5 pt-3 text-[30px] font-semibold leading-[1.1]">
                  {fmtPct(dashData.uptimePct)}
                </b>
                <span className="block px-3.5 pb-2.5 pt-0.5 text-[11.5px] text-[#8a6a6c]">
                  Availability as of {dataset.slots[selectedSlot]}
                </span>
                <i className="block bg-[#5a1315] px-3.5 py-1.5 text-xs font-medium not-italic text-white">
                  Network Uptime
                </i>
              </div>
            </div>

            {/* Charts Grid */}
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
              {/* Doughnut */}
              <div className="overflow-hidden rounded-lg border border-[#ecd8cf] bg-white lg:col-span-4">
                <h3 className="bg-[#5a1315] px-3.5 py-2 text-[12.5px] font-medium text-white">
                  Camera status &middot; {selectedDate},{" "}
                  {dataset.slots[selectedSlot]}
                </h3>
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
                            borderRadius: 6,
                            borderColor: "#ecd8cf",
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
              <div className="overflow-hidden rounded-lg border border-[#ecd8cf] bg-white lg:col-span-8">
                <h3 className="bg-[#5a1315] px-3.5 py-2 text-[12.5px] font-medium text-white">
                  Intraday trend &middot; {selectedDate}
                </h3>
                <div className="p-3.5">
                  <div className="h-[260px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={dashData.intradaySeries}
                        margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#f3e6df" />
                        <XAxis
                          dataKey="slot"
                          tick={{ fontSize: 10, fill: "#8a6a6c" }}
                          interval={3}
                          tickLine={false}
                        />
                        <YAxis
                          tick={{ fontSize: 10, fill: "#8a6a6c" }}
                          tickLine={false}
                        />
                        <Tooltip
                          contentStyle={{
                            fontSize: 12,
                            borderRadius: 6,
                            borderColor: "#ecd8cf",
                          }}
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
                          fill={G}
                          fillOpacity={0.14}
                          strokeWidth={2}
                          connectNulls={false}
                        />
                        <Area
                          type="monotone"
                          dataKey="Inactive"
                          stroke={R}
                          fill={R}
                          fillOpacity={0.14}
                          strokeWidth={2}
                          connectNulls={false}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Daily uptime across the month */}
              <div className="overflow-hidden rounded-lg border border-[#ecd8cf] bg-white lg:col-span-7">
                <h3 className="bg-[#5a1315] px-3.5 py-2 text-[12.5px] font-medium text-white">
                  Daily uptime across the month
                </h3>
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
                          stroke="#f3e6df"
                        />
                        <XAxis
                          dataKey="day"
                          tick={{ fontSize: 10, fill: "#8a6a6c" }}
                          tickLine={false}
                        />
                        <YAxis
                          domain={[0, 100]}
                          tickFormatter={(v) => `${v}%`}
                          tick={{ fontSize: 10, fill: "#8a6a6c" }}
                          tickLine={false}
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
                            borderRadius: 6,
                            borderColor: "#ecd8cf",
                          }}
                        />
                        <Bar dataKey="uptime" radius={[3, 3, 0, 0]}>
                          {dashData.dailySeries.map((entry) => (
                            <Cell
                              key={entry.fullDate}
                              fill={
                                entry.fullDate === selectedDate ? MR : "#d9b3b3"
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
              <div className="overflow-hidden rounded-lg border border-[#ecd8cf] bg-white lg:col-span-5">
                <h3 className="bg-[#5a1315] px-3.5 py-2 text-[12.5px] font-medium text-white">
                  Insights
                </h3>
                <div className="p-3.5">
                  <ul className="divide-y divide-dashed divide-[#ecd8cf]">
                    {dashData.insights.map((item) => (
                      <li
                        key={item.label}
                        className="flex items-center justify-between gap-2.5 py-2 leading-snug first:pt-0 last:pb-0"
                      >
                        <span>{item.label}</span>
                        <b
                          className={cn(
                            "text-[15px] font-bold",
                            item.tone === "g"
                              ? "text-[#1f9d57]"
                              : item.tone === "r"
                                ? "text-[#c62828]"
                                : "text-[#9b1b30]"
                          )}
                        >
                          {item.value}
                        </b>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Project-wise cameras */}
              <div className="overflow-hidden rounded-lg border border-[#ecd8cf] bg-white lg:col-span-12">
                <h3 className="bg-[#5a1315] px-3.5 py-2 text-[12.5px] font-medium text-white">
                  Project-wise cameras &middot; {dashData.availProjects.length}{" "}
                  projects with cameras
                </h3>
                <div className="p-3.5">
                  <div className="mb-3 flex flex-wrap items-center gap-2">
                    {(
                      [
                        ["all", "All", dashData.projectStats.length],
                        [
                          "ok",
                          "All cameras online",
                          dashData.okProjects.length,
                        ],
                        [
                          "part",
                          "Some cameras down",
                          dashData.partialProjects.length,
                        ],
                        [
                          "down",
                          "All cameras down",
                          dashData.zeroProjects.length,
                        ],
                      ] as const
                    ).map(([key, label, cnt]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setProjFilter(key)}
                        className={cn(
                          "rounded-full border px-3.5 py-1 text-xs font-medium transition",
                          projFilter === key
                            ? "border-[#9b1b30] bg-[#9b1b30] text-white"
                            : "border-[#ecd8cf] bg-white text-[#3b1f22] hover:bg-[#fdf3ee]"
                        )}
                      >
                        {label} <span className="ml-1 font-bold">{cnt}</span>
                      </button>
                    ))}

                    <span className="ml-2 flex gap-1 rounded-lg border border-[#ecd8cf] bg-white p-[3px]">
                      {(
                        [
                          ["list", "Bars"],
                          ["time", "Timeline"],
                          ["tiles", "Tiles"],
                        ] as const
                      ).map(([k, lbl]) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => setProjView(k)}
                          className={cn(
                            "rounded-md px-3.5 py-1 text-xs font-semibold transition",
                            projView === k
                              ? "bg-[#9b1b30] text-white"
                              : "text-[#8a6a6c] hover:text-[#5a1315]"
                          )}
                        >
                          {lbl}
                        </button>
                      ))}
                    </span>

                    <span className="ml-auto flex flex-wrap items-center gap-3 text-[11.5px] text-[#8a6a6c]">
                      <span className="inline-flex items-center gap-1">
                        <span className="inline-block h-3.5 w-3.5 rounded-[3px] bg-[#1f9d57]" />
                        Online
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="inline-block h-3.5 w-3.5 rounded-[3px] bg-[#d9962b]" />
                        Some down
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="inline-block h-3.5 w-3.5 rounded-[3px] bg-[#c62828]" />
                        Down
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="inline-block h-3.5 w-3.5 rounded-[3px] bg-[#d8c9c6]" />
                        No reading
                      </span>
                    </span>
                  </div>

                  {dashData.filteredProjects.length === 0 ? (
                    <div className="py-12 text-center text-xs text-[#8a6a6c]">
                      No projects in this group.
                    </div>
                  ) : projView === "list" ? (
                    <div className="max-h-[620px] overflow-auto">
                      <div className="sticky top-0 z-10 grid grid-cols-2 items-center gap-3.5 border-b border-[#ecd8cf] bg-white px-1.5 py-2 text-[11.5px] font-semibold text-[#8a6a6c] md:grid-cols-[minmax(200px,1.3fr)_2.2fr_80px_110px]">
                        <span>Project</span>
                        <span>Cameras online vs down</span>
                        <span className="text-right">Availability</span>
                        <span className="text-center">Status</span>
                      </div>
                      {dashData.filteredProjects.map((x) => {
                        const n = x.a + x.b;
                        const statusClass = !n
                          ? "bg-[#fff3da] text-[#8a5a00]"
                          : !x.b
                            ? "bg-[#e6f6ed] text-[#13683b]"
                            : !x.a
                              ? "bg-[#fdeaea] text-[#c62828]"
                              : "bg-[#fff3da] text-[#8a5a00]";
                        const statusLabel = !n
                          ? "No reading"
                          : !x.b
                            ? "All online"
                            : !x.a
                              ? "All down"
                              : "Partly down";
                        return (
                          <div
                            key={x.p.sno}
                            className="grid grid-cols-2 items-center gap-3.5 border-b border-dashed border-[#ecd8cf] px-1.5 py-2.5 md:grid-cols-[minmax(200px,1.3fr)_2.2fr_80px_110px]"
                          >
                            <div>
                              <b className="block text-[12.5px] font-semibold">
                                {x.p.sno}. {x.p.name}
                              </b>
                              <small className="text-[#8a6a6c]">
                                {x.p.cs.length} camera
                                {x.p.cs.length > 1 ? "s" : ""}
                              </small>
                            </div>
                            <div className="flex h-[26px] gap-0.5 overflow-hidden rounded-[5px] bg-[#eadfdc]">
                              {x.a > 0 && (
                                <span
                                  style={{ flex: x.a }}
                                  className="grid place-items-center whitespace-nowrap bg-[#1f9d57] text-[11px] font-semibold text-white"
                                >
                                  {x.a} online
                                </span>
                              )}
                              {x.b > 0 && (
                                <span
                                  style={{ flex: x.b }}
                                  className="grid place-items-center whitespace-nowrap bg-[#c62828] text-[11px] font-semibold text-white"
                                >
                                  {x.b} down
                                </span>
                              )}
                            </div>
                            <div className="text-right font-semibold">
                              {fmtPct(pct(x.a, x.b))}
                            </div>
                            <span
                              className={cn(
                                "rounded-full px-2.5 py-0.5 text-center text-[11px] font-semibold",
                                statusClass
                              )}
                            >
                              {statusLabel}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ) : projView === "tiles" ? (
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
                      {dashData.filteredProjects.map((x) => {
                        const borderClass =
                          x.a > 0 && x.b === 0
                            ? "border-l-[#1f9d57] bg-white"
                            : x.b > 0 && x.a === 0
                              ? "border-l-[#c62828] bg-[#fff8f8]"
                              : "border-l-[#d9962b] bg-white";
                        return (
                          <div
                            key={x.p.sno}
                            className={cn(
                              "rounded-md border border-[#ecd8cf] border-l-[5px] px-3 py-2.5",
                              borderClass
                            )}
                          >
                            <b
                              title={x.p.name}
                              className="block truncate text-xs font-semibold"
                            >
                              {x.p.sno}. {x.p.name}
                            </b>
                            <div className="my-1.5 flex flex-wrap gap-1">
                              {x.p.cs.map((c, idx) => {
                                const st = ch0(c, selectedDate, selectedSlot);
                                return (
                                  <span
                                    key={`${c.name}-${idx}`}
                                    title={c.name}
                                    className={cn(
                                      "inline-block h-2.5 w-[22px] rounded-[3px]",
                                      st === "A"
                                        ? "bg-[#1f9d57]"
                                        : st === "I"
                                          ? "bg-[#c62828]"
                                          : "bg-[#d8c9c6]"
                                    )}
                                  />
                                );
                              })}
                            </div>
                            <span className="text-[11.5px] text-[#8a6a6c]">
                              {x.a} of {x.a + x.b} online
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="max-h-[560px] overflow-auto">
                      <table className="w-auto border-separate border-spacing-[2px] text-[11.5px]">
                        <thead>
                          <tr>
                            <th className="sticky top-0 bg-[#5a1315] px-2 py-1 text-left font-medium text-white">
                              Project
                            </th>
                            <th className="sticky top-0 bg-[#5a1315] px-2 py-1 text-left font-medium text-white">
                              Online now
                            </th>
                            {activeTimelineSlots.map((k) => (
                              <th
                                key={k}
                                className="sticky top-0 h-[46px] bg-[#5a1315] px-0.5 py-1 text-[10px] font-medium text-white [writing-mode:vertical-rl] rotate-180"
                              >
                                {dataset.slots[k].replace(/ [AP]M/, "")}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {dashData.filteredProjects.map((x) => {
                            const ratio = pct(x.a, x.b) || 0;
                            return (
                              <tr key={x.p.sno} className="group">
                                <td className="whitespace-nowrap px-2 py-0.5 group-hover:bg-[#fff6f1]">
                                  {x.p.sno}. {x.p.name}
                                </td>
                                <td className="whitespace-nowrap px-2 py-0.5 group-hover:bg-[#fff6f1]">
                                  <span className="mr-1.5 inline-block h-2 w-16 overflow-hidden rounded bg-[#f3e6df] align-middle">
                                    <span
                                      className="block h-full bg-[#1f9d57]"
                                      style={{ width: `${ratio}%` }}
                                    />
                                  </span>
                                  {x.a}/{x.a + x.b}
                                </td>
                                {activeTimelineSlots.map((k) => {
                                  const a = x.p.cs.filter(
                                    (c) => ch0(c, selectedDate, k) === "A"
                                  ).length;
                                  const b = x.p.cs.filter(
                                    (c) => ch0(c, selectedDate, k) === "I"
                                  ).length;
                                  const cls =
                                    a + b === 0
                                      ? "bg-[#eadfdc]"
                                      : b === 0
                                        ? "bg-[#1f9d57]"
                                        : a === 0
                                          ? "bg-[#c62828]"
                                          : "bg-[#d9962b]";
                                  return (
                                    <td
                                      key={k}
                                      title={`${x.p.name} · ${dataset.slots[k]}: ${a} of ${a + b} online`}
                                      className={cn(
                                        "h-5 min-w-[20px] rounded-[3px]",
                                        cls
                                      )}
                                    />
                                  );
                                })}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>

              {/* Needs attention table */}
              <div className="overflow-hidden rounded-lg border border-[#ecd8cf] bg-white lg:col-span-12">
                <h3 className="bg-[#5a1315] px-3.5 py-2 text-[12.5px] font-medium text-white">
                  Needs attention &middot; all cameras, {selectedDate} up to{" "}
                  {dataset.slots[selectedSlot]}
                </h3>
                <div className="flex flex-wrap items-center gap-2.5 border-b border-[#ecd8cf] bg-[#fdf3ee] px-3 py-2">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8a6a6c]" />
                    <input
                      value={attnQuery}
                      onChange={(e) => setAttnQuery(e.target.value)}
                      placeholder="Search project or camera"
                      className="rounded-md border border-[#ecd8cf] bg-white py-1.5 pl-8 pr-3 text-xs outline-none focus:border-[#9b1b30]"
                    />
                  </div>
                  <select
                    value={attnStatus}
                    onChange={(e) =>
                      setAttnStatus(e.target.value as "all" | "I" | "A")
                    }
                    className="rounded-md border border-[#ecd8cf] bg-white px-2.5 py-1.5 text-xs font-medium outline-none focus:border-[#9b1b30]"
                  >
                    <option value="all">All cameras</option>
                    <option value="I">Inactive</option>
                    <option value="A">Active</option>
                  </select>
                  <span className="flex-1" />
                  <span className="text-xs text-[#8a6a6c]">
                    Each reading counts as 30 min
                  </span>
                </div>

                <div className="max-h-[62vh] overflow-auto">
                  <table className="w-full border-collapse text-[11.5px]">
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
                            className="sticky top-0 whitespace-nowrap bg-[#5a1315] px-2.5 py-2 text-left font-medium text-white"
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
                            className="py-10 text-center text-xs text-[#8a6a6c]"
                          >
                            No cameras match.
                          </td>
                        </tr>
                      ) : (
                        filteredAttentionRows.map((x, idx) => (
                          <tr
                            key={`${x.c.sno}-${x.c.name}-${idx}`}
                            className="border-b border-[#f3e6df] hover:bg-[#fff6f1]"
                          >
                            <td className="whitespace-nowrap px-2.5 py-1.5">
                              {idx + 1}
                            </td>
                            <td className="whitespace-nowrap px-2.5 py-1.5">
                              {x.c.project}
                            </td>
                            <td className="whitespace-nowrap px-2.5 py-1.5">
                              {x.c.name}
                            </td>
                            <td className="whitespace-nowrap px-2.5 py-1.5">
                              {cameraType(x.c.name)}
                            </td>
                            <td className="whitespace-nowrap px-2.5 py-1.5">
                              <span
                                className={cn(
                                  "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                                  x.now === "A"
                                    ? "bg-[#e6f6ed] text-[#13683b]"
                                    : x.now === "I"
                                      ? "bg-[#fdeaea] text-[#c62828]"
                                      : "bg-[#fff3da] text-[#8a5a00]"
                                )}
                              >
                                {x.now === "A"
                                  ? "Active"
                                  : x.now === "I"
                                    ? "Inactive"
                                    : "No reading"}
                              </span>
                            </td>
                            <td className="whitespace-nowrap px-2.5 py-1.5">
                              {x.now === "I" ? dataset.slots[x.st] : "–"}
                            </td>
                            <td className="whitespace-nowrap px-2.5 py-1.5">
                              {fmtHalfHourMinutes(x.dn)}
                            </td>
                            <td className="whitespace-nowrap px-2.5 py-1.5">
                              {fmtPct(x.up)}
                            </td>
                            <td className="whitespace-nowrap px-2.5 py-1.5">
                              {x.days || "–"}
                            </td>
                            <td className="whitespace-nowrap px-2.5 py-1.5">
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
              {reportTableCard(true)}
            </div>
          </>
        )
      ) : (
        /* REPORT TAB */
        reportTableCard(false)
      )}
    </div>
  );
}

function StatusCell({ val }: { val: string }) {
  if (val === "A") {
    return (
      <td className="whitespace-nowrap bg-[#e6f6ed] px-2.5 py-1.5 text-[#13683b]">
        Active
      </td>
    );
  }
  if (val === "I") {
    return (
      <td className="whitespace-nowrap bg-[#fdeaea] px-2.5 py-1.5 text-[#c62828]">
        Inactive
      </td>
    );
  }
  return (
    <td className="whitespace-nowrap px-2.5 py-1.5 text-[#b9a3a0]">–</td>
  );
}

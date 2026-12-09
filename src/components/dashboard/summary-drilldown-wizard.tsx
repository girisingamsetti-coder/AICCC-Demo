"use client";

import { useMemo, useState } from "react";
import {
  Search,
  Download,
  ChevronLeft,
  ChevronRight,
  ListChecks,
  FileText,
  AlertTriangle,
  CalendarDays,
  Layers,
  ArrowLeft,
  Eye,
} from "lucide-react";
import type { EntryLogRow } from "@/lib/types";
import { exportToExcel } from "@/lib/export-excel";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import {
  sortRows,
  toggleSortState,
  type SortState,
} from "@/lib/table-sort";
import { SortIcon } from "@/components/dashboard/sort-icon";

type DrilldownSortKey =
  | "sno"
  | "project"
  | "teamMember"
  | "category"
  | "formTitle"
  | "formId"
  | "createdDate"
  | "actionDate"
  | "level"
  | "action"
  | "issues"
  | "remarks";

const DRILLDOWN_COLUMNS: {
  key: DrilldownSortKey;
  label: string;
  align?: "center" | "left";
}[] = [
  { key: "sno", label: "S.No", align: "center" },
  { key: "project", label: "Project Name" },
  { key: "teamMember", label: "Team Member" },
  { key: "category", label: "Category" },
  { key: "formTitle", label: "Sub-Category / Form Title" },
  { key: "formId", label: "Form ID", align: "center" },
  { key: "createdDate", label: "Created Date", align: "center" },
  { key: "actionDate", label: "Action Date", align: "center" },
  { key: "level", label: "Level", align: "center" },
  { key: "action", label: "Action", align: "center" },
  { key: "issues", label: "Issues", align: "center" },
  { key: "remarks", label: "Remarks" },
];

export interface SummaryCellSelection {
  projectName: string | null; // null = TOTAL across filtered projects
  level: "Level 1" | "Level 2" | "Level 3" | "all";
  action: "approved" | "rejected" | "submitted";
  stageLabel: string;
  statusLabel: string;
  expectedCount: number;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selection: SummaryCellSelection | null;
  entries: EntryLogRow[];
  filteredProjectNames: Set<string>;
  dateFrom: string;
  dateTo: string;
}

function getEffectiveDate(e: EntryLogRow): string {
  return e["Action Date"] || e["Created Date"] || "";
}

export function SummaryDrilldownWizard({
  open,
  onOpenChange,
  selection,
  entries,
  filteredProjectNames,
  dateFrom,
  dateTo,
}: Props) {
  const [step, setStep] = useState<1 | 2>(1);
  const [query, setQuery] = useState("");
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [sort, setSort] = useState<SortState<DrilldownSortKey>>({
    key: null,
    dir: "asc",
  });

  // Reset wizard step & search whenever a new cell is opened
  const selectionKey = selection
    ? `${selection.projectName ?? "ALL"}-${selection.level}-${selection.action}`
    : "";
  const [lastKey, setLastKey] = useState("");
  if (selectionKey !== lastKey) {
    setLastKey(selectionKey);
    setStep(1);
    setQuery("");
    setSelectedIdx(0);
  }

  // Filter exact Daily Entry Log records matching the clicked Summary cell
  const matchingRecords = useMemo(() => {
    if (!selection || !dateFrom || !dateTo) return [];

    return entries
      .filter((e) => {
        const proj = e["Project Name"] || "";
        if (selection.projectName !== null) {
          if (proj !== selection.projectName) return false;
        } else {
          if (!filteredProjectNames.has(proj)) return false;
        }

        const d = getEffectiveDate(e);
        if (!d || d < dateFrom || d > dateTo) return false;

        if (selection.level !== "all" && e["Action Level"] !== selection.level) {
          return false;
        }

        const act = (e["Action (Approved / Rejected)"] || "").toLowerCase();
        if (selection.action === "approved") return act === "approved";
        if (selection.action === "rejected") return act === "rejected";
        if (selection.action === "submitted") return act.includes("submitted");
        return false;
      })
      .sort((a, b) => getEffectiveDate(b).localeCompare(getEffectiveDate(a)));
  }, [selection, entries, filteredProjectNames, dateFrom, dateTo]);

  const searchedRecords = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return matchingRecords;
    return matchingRecords.filter(
      (e) =>
        (e["Project Name"] || "").toLowerCase().includes(q) ||
        (e["Category"] || "").toLowerCase().includes(q) ||
        (e["Sub-Category / Form Title"] || "").toLowerCase().includes(q) ||
        (e["Form ID"] || "").toLowerCase().includes(q) ||
        (e["Team Member"] || "").toLowerCase().includes(q) ||
        (e["Remarks"] || "").toLowerCase().includes(q)
    );
  }, [matchingRecords, query]);

  const indexedRecords = useMemo(
    () => searchedRecords.map((row, idx) => ({ row, sno: idx + 1 })),
    [searchedRecords]
  );

  const sortedRecords = useMemo(
    () =>
      sortRows(indexedRecords, sort, {
        sno: (x) => x.sno,
        project: (x) => x.row["Project Name"],
        teamMember: (x) => x.row["Team Member"],
        category: (x) => x.row.Category,
        formTitle: (x) => x.row["Sub-Category / Form Title"],
        formId: (x) => x.row["Form ID"],
        createdDate: (x) => x.row["Created Date"],
        actionDate: (x) => x.row["Action Date"],
        level: (x) => x.row["Action Level"],
        action: (x) => x.row["Action (Approved / Rejected)"],
        issues: (x) => parseInt(x.row["Issues Raised"] || "0", 10) || 0,
        remarks: (x) => x.row.Remarks,
      }),
    [indexedRecords, sort]
  );

  const safeIdx = Math.min(
    selectedIdx,
    Math.max(0, sortedRecords.length - 1)
  );
  const activeRecord = sortedRecords[safeIdx]?.row ?? null;

  function handleInspectRecord(idx: number) {
    setSelectedIdx(idx);
    setStep(2);
  }

  if (!selection) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] w-[97vw] max-w-[1640px] flex-col gap-0 overflow-hidden border-[#8B1E3F]/20 p-0 sm:max-w-[1640px]">
        {/* Wizard Header */}
        <DialogHeader className="shrink-0 border-b border-slate-200 bg-[#FDF6EE] px-5 py-3.5 text-left">
          <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
            <div>
              <DialogTitle className="font-[family-name:var(--font-playfair)] text-base font-bold text-[#8B1E3F]">
                Summary Records Wizard
              </DialogTitle>
              <DialogDescription className="mt-0.5 text-xs text-slate-600">
                Drill-down into matching Daily Entry Log records for{" "}
                <span className="font-semibold text-slate-800">
                  {selection.projectName ?? "All Filtered Projects (TOTAL)"}
                </span>
              </DialogDescription>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-[#8B1E3F] ring-1 ring-[#8B1E3F]/20">
                <Layers className="h-3 w-3" />
                {selection.stageLabel} · {selection.statusLabel}
              </span>
              {dateFrom && dateTo && (
                <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 ring-1 ring-slate-200">
                  <CalendarDays className="h-3 w-3 text-[#8B1E3F]" />
                  {dateFrom} to {dateTo}
                </span>
              )}
            </div>
          </div>

          {/* 2-Step Wizard Stepper */}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className={cn(
                "flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition",
                step === 1
                  ? "border-[#8B1E3F] bg-[#8B1E3F] text-white shadow-sm"
                  : "border-slate-200 bg-white text-slate-600 hover:border-[#8B1E3F]/30"
              )}
            >
              <span
                className={cn(
                  "grid h-4 w-4 place-items-center rounded-full text-[10px] font-bold",
                  step === 1
                    ? "bg-white text-[#8B1E3F]"
                    : "bg-slate-100 text-slate-600"
                )}
              >
                1
              </span>
              <ListChecks className="h-3.5 w-3.5" />
              <span>Daily Entry Records ({matchingRecords.length})</span>
            </button>

            <ChevronRight className="h-3.5 w-3.5 text-slate-400" />

            <button
              type="button"
              onClick={() => {
                if (searchedRecords.length > 0) setStep(2);
              }}
              disabled={sortedRecords.length === 0}
              className={cn(
                "flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50",
                step === 2
                  ? "border-[#8B1E3F] bg-[#8B1E3F] text-white shadow-sm"
                  : "border-slate-200 bg-white text-slate-600 hover:border-[#8B1E3F]/30"
              )}
            >
              <span
                className={cn(
                  "grid h-4 w-4 place-items-center rounded-full text-[10px] font-bold",
                  step === 2
                    ? "bg-white text-[#8B1E3F]"
                    : "bg-slate-100 text-slate-600"
                )}
              >
                2
              </span>
              <FileText className="h-3.5 w-3.5" />
              <span>Record Details</span>
            </button>
          </div>
        </DialogHeader>

        {/* Wizard Body */}
        {step === 1 ? (
          <div className="flex min-h-0 flex-1 flex-col gap-3 p-4">
            {/* Step 1 Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setSelectedIdx(0);
                  }}
                  placeholder="Search form ID, category, member, remarks..."
                  className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 text-xs outline-none transition focus:border-[#8B1E3F] focus:bg-white focus:ring-2 focus:ring-[#8B1E3F]/10"
                />
              </div>

              <div className="flex items-center gap-2.5">
                <span className="text-xs text-slate-500">
                  Showing{" "}
                  <strong className="text-[#8B1E3F]">
                    {searchedRecords.length}
                  </strong>{" "}
                  of {matchingRecords.length} records
                </span>
                <button
                  type="button"
                  disabled={sortedRecords.length === 0}
                  onClick={() => {
                    const headers = [
                      "S.No",
                      "Project Name",
                      "Team Member",
                      "Category",
                      "Sub-Category / Form Title",
                      "Form ID",
                      "Reporting Month",
                      "Created Date",
                      "Action Date",
                      "Action Level",
                      "Action (Approved / Rejected)",
                      "Issues Raised",
                      "Remarks",
                    ];
                    const rows = sortedRecords.map(({ row: r }, i) => ({
                      "S.No": String(i + 1),
                      "Project Name": r["Project Name"],
                      "Team Member": r["Team Member"],
                      Category: r.Category,
                      "Sub-Category / Form Title":
                        r["Sub-Category / Form Title"],
                      "Form ID": r["Form ID"],
                      "Reporting Month": r["Reporting Month"],
                      "Created Date": r["Created Date"],
                      "Action Date": r["Action Date"],
                      "Action Level": r["Action Level"],
                      "Action (Approved / Rejected)":
                        r["Action (Approved / Rejected)"],
                      "Issues Raised": r["Issues Raised"],
                      Remarks: r.Remarks,
                    }));
                    void exportToExcel(
                      rows,
                      `Drilldown_${selection.projectName || "Total"}_${selection.statusLabel}`,
                      "Matching Records",
                      headers
                    );
                  }}
                  className="flex h-8 items-center gap-1.5 rounded-lg bg-[#8B1E3F] px-3 text-xs font-semibold text-white shadow-sm transition hover:bg-[#7A1A37] disabled:opacity-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export
                </button>
              </div>
            </div>

            {/* Step 1 Records Table */}
            <div className="min-h-0 flex-1 overflow-auto rounded-xl border border-slate-200 bg-white">
              <table className="w-full border-collapse text-left text-[11.5px]">
                <thead className="sticky top-0 z-10 bg-[#8B1E3F] text-white">
                  <tr>
                    {DRILLDOWN_COLUMNS.map((col) => (
                      <th
                        key={col.key}
                        onClick={() => {
                          setSort((s) => toggleSortState(s, col.key));
                          setSelectedIdx(0);
                        }}
                        className={cn(
                          "cursor-pointer whitespace-nowrap border-r border-white/20 px-2 py-2 font-semibold select-none hover:bg-[#7A1A37]",
                          col.align === "center" && "text-center"
                        )}
                      >
                        <span className="inline-flex items-center gap-1">
                          {col.label}
                          <SortIcon active={sort.key === col.key} dir={sort.dir} />
                        </span>
                      </th>
                    ))}
                    <th className="whitespace-nowrap px-2 py-2 text-center font-semibold">
                      Details
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sortedRecords.length === 0 ? (
                    <tr>
                      <td
                        colSpan={13}
                        className="py-10 text-center text-xs text-slate-400"
                      >
                        No matching daily entry records found.
                      </td>
                    </tr>
                  ) : (
                    sortedRecords.map(({ row, sno }, idx) => {
                      const actLower = (
                        row["Action (Approved / Rejected)"] || ""
                      ).toLowerCase();
                      const issues =
                        parseInt(row["Issues Raised"] || "0", 10) || 0;
                      return (
                        <tr
                          key={`${row["Project Name"]}-${row["Form ID"]}-${row["Action Date"]}-${idx}`}
                          onClick={() => handleInspectRecord(idx)}
                          className="cursor-pointer border-b border-slate-100 transition hover:bg-[#FDF6EE]/60"
                        >
                          <td className="px-2 py-2 text-center font-semibold text-slate-400">
                            {sno}
                          </td>
                          <td className="max-w-[130px] truncate px-2 py-2 font-medium text-slate-800">
                            {row["Project Name"]}
                          </td>
                          <td className="whitespace-nowrap px-2 py-2 text-slate-600">
                            {row["Team Member"] || "-"}
                          </td>
                          <td className="whitespace-nowrap px-2 py-2">
                            <span className="rounded bg-[#FDF0DC] px-1.5 py-0.5 text-[10px] font-medium text-[#8B1E3F]">
                              {row.Category}
                            </span>
                          </td>
                          <td className="max-w-[165px] truncate px-2 py-2 text-slate-600">
                            {row["Sub-Category / Form Title"]}
                          </td>
                          <td className="whitespace-nowrap px-2 py-2 text-center font-mono text-[10px] text-slate-600">
                            {row["Form ID"]}
                          </td>
                          <td className="whitespace-nowrap px-2 py-2 text-center text-slate-500">
                            {row["Created Date"]}
                          </td>
                          <td className="whitespace-nowrap px-2 py-2 text-center text-slate-500">
                            {row["Action Date"] || "-"}
                          </td>
                          <td className="whitespace-nowrap px-2 py-2 text-center">
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                              {row["Action Level"]}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-2 py-2 text-center">
                            <span
                              className={cn(
                                "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                                actLower === "approved"
                                  ? "bg-emerald-100 text-emerald-700"
                                  : actLower === "rejected"
                                    ? "bg-red-100 text-red-700"
                                    : "bg-blue-100 text-blue-700"
                              )}
                            >
                              {row["Action (Approved / Rejected)"]}
                            </span>
                          </td>
                          <td className="px-2 py-2 text-center">
                            {issues > 0 ? (
                              <span className="inline-flex items-center gap-0.5 font-semibold text-red-600">
                                <AlertTriangle className="h-3 w-3" />
                                {issues}
                              </span>
                            ) : (
                              <span className="text-slate-300">0</span>
                            )}
                          </td>
                          <td className="max-w-[130px] truncate px-2 py-2 text-slate-500">
                            {row.Remarks || "-"}
                          </td>
                          <td className="px-2 py-2 text-center">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleInspectRecord(idx);
                              }}
                              className="inline-flex items-center gap-1 rounded-md border border-[#8B1E3F]/20 bg-[#FDF0F2] px-2 py-1 text-[10px] font-semibold text-[#8B1E3F] transition hover:bg-[#8B1E3F] hover:text-white"
                            >
                              <Eye className="h-3 w-3" />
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
          </div>
        ) : (
          /* Step 2: Record Inspector */
          <div className="flex min-h-0 flex-1 flex-col justify-between gap-4 overflow-y-auto p-5">
            {activeRecord ? (
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                      Record {safeIdx + 1} of {sortedRecords.length}
                    </p>
                    <h4 className="text-base font-bold text-[#8B1E3F]">
                      {activeRecord["Project Name"]} · {activeRecord["Form ID"]}
                    </h4>
                  </div>
                  <span
                    className={cn(
                      "rounded-full px-3 py-1 text-xs font-bold",
                      activeRecord["Action (Approved / Rejected)"].toLowerCase() ===
                        "approved"
                        ? "bg-emerald-100 text-emerald-700"
                        : activeRecord[
                              "Action (Approved / Rejected)"
                            ].toLowerCase() === "rejected"
                          ? "bg-red-100 text-red-700"
                          : "bg-blue-100 text-blue-700"
                    )}
                  >
                    {activeRecord["Action Level"]} —{" "}
                    {activeRecord["Action (Approved / Rejected)"]}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <DetailItem
                    label="Project Name"
                    value={activeRecord["Project Name"]}
                  />
                  <DetailItem label="Category" value={activeRecord.Category} />
                  <DetailItem
                    label="Form Title"
                    value={activeRecord["Sub-Category / Form Title"]}
                  />
                  <DetailItem
                    label="Form ID"
                    value={activeRecord["Form ID"]}
                  />
                  <DetailItem
                    label="Team Member"
                    value={activeRecord["Team Member"] || "-"}
                  />
                  <DetailItem
                    label="Reporting Month"
                    value={activeRecord["Reporting Month"] || "-"}
                  />
                  <DetailItem
                    label="Created Date"
                    value={activeRecord["Created Date"] || "-"}
                  />
                  <DetailItem
                    label="Action Date"
                    value={activeRecord["Action Date"] || "-"}
                  />
                  <DetailItem
                    label="Issues Raised"
                    value={activeRecord["Issues Raised"] || "0"}
                  />
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                    Remarks
                  </p>
                  <p className="mt-1 text-xs text-slate-700">
                    {activeRecord.Remarks || "No remarks recorded for this action."}
                  </p>
                </div>
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Table
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safeIdx <= 0}
                  onClick={() => setSelectedIdx(Math.max(0, safeIdx - 1))}
                  className="flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Previous
                </button>
                <button
                  type="button"
                  disabled={safeIdx >= sortedRecords.length - 1}
                  onClick={() =>
                    setSelectedIdx(
                      Math.min(sortedRecords.length - 1, safeIdx + 1)
                    )
                  }
                  className="flex h-8 items-center gap-1 rounded-lg bg-[#8B1E3F] px-3 text-xs font-semibold text-white transition hover:bg-[#7A1A37] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-slate-200/80 bg-white p-3">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </p>
      <p className="mt-1 text-xs font-semibold text-slate-800">{value}</p>
    </div>
  );
}

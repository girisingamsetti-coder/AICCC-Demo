import type {
  Project,
  EntryLogRow,
  SummaryRow,
  SummaryTotal,
  ComputedSummary,
} from "@/lib/types";

function parseDate(s: string): Date | null {
  if (!s) return null;
  // Accept YYYY-MM-DD
  const d = new Date(s + "T00:00:00");
  if (isNaN(d.getTime())) return null;
  return d;
}

function sameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/**
 * Compute the Final Output Summary for a given selected date,
 * derived from the raw Daily Entry Log entries.
 */
export function computeSummary(
  projects: Project[],
  entries: EntryLogRow[],
  selectedDateStr: string
): ComputedSummary {
  const selectedDate = parseDate(selectedDateStr);

  const totals: SummaryTotal = {
    created_on: 0,
    l1a: 0,
    l1r: 0,
    l1p: 0,
    l2a: 0,
    l2r: 0,
    l2p: 0,
    l3a: 0,
    l3r: 0,
    l3p: 0,
    cum_created: 0,
    cum_l3a: 0,
    cum_all_appr: 0,
    cum_all_rej: 0,
    cum_pending: 0,
  };

  const rows: SummaryRow[] = projects.map((p) => {
    let createdOn = 0;
    let l1a = 0,
      l1r = 0,
      l1p = 0;
    let l2a = 0,
      l2r = 0,
      l2p = 0;
    let l3a = 0,
      l3r = 0,
      l3p = 0;
    let cumCreated = 0;
    let cumAllAppr = 0; // ALL approvals (PMC + PGMC + APCRDA)
    let cumAllRej = 0;  // ALL rejections (PMC + PGMC + APCRDA)
    let cumL3Only = 0;  // Level 3 (APCRDA) approved only
    let lastActivityDate: Date | null = null;

    for (const e of entries) {
      if (e["Project Name"] !== p.projectName) continue;

      const createdD = parseDate(e["Created Date"] || "");
      const actionD = parseDate(e["Action Date"] || "");
      const level = e["Action Level"] || "";
      const action = e["Action (Approved / Rejected)"] || "";

      // Cumulative created (till selected date)
      if (
        createdD &&
        selectedDate &&
        createdD.getTime() <= selectedDate.getTime()
      ) {
        cumCreated += 1;
      }
      // Created on selected date
      if (createdD && selectedDate && sameDay(createdD, selectedDate)) {
        createdOn += 1;
      }
      // Approved / Rejected happen on the Action Date == selected date
      if (actionD && selectedDate && sameDay(actionD, selectedDate)) {
        if (level === "Level 1" && action === "Approved") l1a += 1;
        else if (level === "Level 1" && action === "Rejected") l1r += 1;
        else if (level === "Level 2" && action === "Approved") l2a += 1;
        else if (level === "Level 2" && action === "Rejected") l2r += 1;
        else if (level === "Level 3" && action === "Approved") l3a += 1;
        else if (level === "Level 3" && action === "Rejected") l3r += 1;
      }
      // In Progress at a level = submitted to that level (the form is
      // pending at that level waiting for approval/rejection).
      // "Submitted for approval" IS the in-progress state — it should
      // always count as In Progress at its level as long as the form
      // was created on or before the selected date.
      if (
        createdD &&
        selectedDate &&
        createdD.getTime() <= selectedDate.getTime()
      ) {
        const isSubmitted = action.toLowerCase().includes("submitted");
        if (isSubmitted) {
          if (level === "Level 1") l1p += 1;
          else if (level === "Level 2") l2p += 1;
          else if (level === "Level 3") l3p += 1;
        }
      }
      // Cumulative approved at ANY level (PMC, PGMC, or APCRDA) —
      // for the "Approved" column in the Cumulative Status table.
      if (
        actionD &&
        selectedDate &&
        actionD.getTime() <= selectedDate.getTime() &&
        action === "Approved"
      ) {
        cumAllAppr += 1;
        // Also track Level 3 only (for KPI card + pending calculation)
        if (level === "Level 3") {
          cumL3Only += 1;
        }
      }
      // Cumulative rejected at ANY level (PMC, PGMC, or APCRDA) —
      // for the "Rejected" column in the Cumulative Status table.
      if (
        actionD &&
        selectedDate &&
        actionD.getTime() <= selectedDate.getTime() &&
        action === "Rejected"
      ) {
        cumAllRej += 1;
      }
      // Last activity date
      if (actionD) {
        if (!lastActivityDate || actionD.getTime() > lastActivityDate.getTime()) {
          lastActivityDate = actionD;
        }
      }
    }

    const cumPending = cumCreated - cumL3Only;
    const isActive =
      createdOn ||
      l1a ||
      l1r ||
      l1p ||
      l2a ||
      l2r ||
      l2p ||
      l3a ||
      l3r ||
      l3p;

    totals.created_on += createdOn;
    totals.l1a += l1a;
    totals.l1r += l1r;
    totals.l1p += l1p;
    totals.l2a += l2a;
    totals.l2r += l2r;
    totals.l2p += l2p;
    totals.l3a += l3a;
    totals.l3r += l3r;
    totals.l3p += l3p;
    totals.cum_created += cumCreated;
    totals.cum_l3a += cumL3Only;
    totals.cum_all_appr += cumAllAppr;
    totals.cum_all_rej += cumAllRej;
    totals.cum_pending += cumPending;

    return {
      projectName: p.projectName,
      hod: p.hod,
      contractor: p.contractor,
      pmc: p.pmc,
      createdOnDate: createdOn,
      lvl1ApprOnDate: l1a,
      lvl1RejOnDate: l1r,
      lvl1ProgressOnDate: l1p,
      lvl2ApprOnDate: l2a,
      lvl2RejOnDate: l2r,
      lvl2ProgressOnDate: l2p,
      lvl3ApprOnDate: l3a,
      lvl3RejOnDate: l3r,
      lvl3ProgressOnDate: l3p,
      cumCreated,
      cumLvl3Appr: cumAllAppr,
      cumRejected: cumAllRej,
      cumPending,
      lastActivityDate: lastActivityDate
        ? lastActivityDate.toISOString().slice(0, 10)
        : "-",
      todayActivityStatus: isActive ? "Active" : "No Activity",
    };
  });

  return { rows, total: totals };
}

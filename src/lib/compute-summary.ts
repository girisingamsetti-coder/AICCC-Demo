import type {
  Project,
  EntryLogRow,
  SummaryRow,
  SummaryTotal,
  ComputedSummary,
} from "@/lib/types";

function parseDate(s: string): Date | null {
  if (!s) return null;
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
 * Form lifecycle state.
 * - "not_started": no actions yet
 * - "at_pmc": form is at PMC (Level 1), waiting for approval/rejection
 * - "at_pgmc": form is at PGMC (Level 2), waiting
 * - "at_apcrda": form is at APCRDA (Level 3), waiting
 * - "done": form is fully approved at Level 3
 */
type FormState = "not_started" | "at_pmc" | "at_pgmc" | "at_apcrda" | "done";

/**
 * Apply a single action to update the form's state.
 * - Submit at Level N → form is at that level
 * - Approve at Level 1 → form moves to PGMC (next day)
 * - Approve at Level 2 → form moves to APCRDA (next day)
 * - Approve at Level 3 → form is done
 * - Reject at ANY level → form goes back to PMC
 */
function applyAction(state: FormState, level: string, action: string): FormState {
  const act = (action || "").toLowerCase();
  if (act.includes("submitted")) {
    if (level === "Level 1") return "at_pmc";
    if (level === "Level 2") return "at_pgmc";
    if (level === "Level 3") return "at_apcrda";
  }
  if (act === "approved") {
    if (level === "Level 1") return "at_pgmc";
    if (level === "Level 2") return "at_apcrda";
    if (level === "Level 3") return "done";
  }
  if (act === "rejected") {
    // Rejection at any level sends the form back to PMC
    return "at_pmc";
  }
  return state;
}

/**
 * Get the effective date for an entry: use Action Date if available,
 * otherwise fall back to Created Date.
 */
function entryDate(e: EntryLogRow): string {
  return e["Action Date"] || e["Created Date"] || "";
}

/**
 * Compute the Final Output Summary for a given selected date.
 *
 * The summary uses a **per-form state machine** that tracks each form's
 * lifecycle across days:
 *
 * 1. When a form is submitted to PMC, it shows as PMC "In Progress" on that day.
 * 2. If PMC approves on that day, it shows as PMC "Approved".
 * 3. The NEXT day, the form automatically shows as PGMC "In Progress" (no
 *    explicit PGMC Submit entry needed).
 * 4. If PGMC approves, PGMC "Approved" on that day; next day APCRDA "In Progress".
 * 5. If rejected at any level, "Rejected" on that day; next day back to PMC "In Progress".
 *
 * Forms are grouped by Project Name + Form ID. Each group represents one
 * form's action history. The state is computed by walking through actions
 * in chronological order.
 */
export function computeSummary(
  projects: Project[],
  entries: EntryLogRow[],
  selectedDateStr: string
): ComputedSummary {
  const selectedDate = parseDate(selectedDateStr);

  const totals: SummaryTotal = {
    created_on: 0,
    l1a: 0, l1r: 0, l1p: 0,
    l2a: 0, l2r: 0, l2p: 0,
    l3a: 0, l3r: 0, l3p: 0,
    cum_created: 0,
    cum_l3a: 0,
    cum_all_appr: 0,
    cum_all_rej: 0,
    cum_pending: 0,
  };

  // ---- Group entries by form (Project Name + Form ID) ----
  const formGroups = new Map<string, EntryLogRow[]>();
  for (const e of entries) {
    const key = `${e["Project Name"]}||${e["Form ID"] || ""}`;
    if (!formGroups.has(key)) formGroups.set(key, []);
    formGroups.get(key)!.push(e);
  }

  const rows: SummaryRow[] = projects.map((p) => {
    let createdOn = 0;
    let l1a = 0, l1r = 0, l1p = 0;
    let l2a = 0, l2r = 0, l2p = 0;
    let l3a = 0, l3r = 0, l3p = 0;
    let cumCreated = 0;
    let cumAllAppr = 0;
    let cumAllRej = 0;
    let cumL3Only = 0;
    let lastActivityDate: Date | null = null;

    // Find all form groups belonging to this project
    for (const [key, formEntries] of formGroups) {
      const [projName] = key.split("||");
      if (projName !== p.projectName) continue;

      // Sort entries by effective date, then by action priority
      // (Submitted before Approved/Rejected on the same date, since
      // a form must be submitted before it can be approved/rejected).
      const actionPriority = (a: string) => {
        const act = (a || "").toLowerCase();
        if (act.includes("submitted")) return 0;
        if (act === "approved") return 1;
        if (act === "rejected") return 1;
        return 2;
      };
      const sorted = [...formEntries].sort((a, b) => {
        const da = entryDate(a);
        const db = entryDate(b);
        if (da !== db) return da.localeCompare(db);
        return actionPriority(a["Action (Approved / Rejected)"]) - actionPriority(b["Action (Approved / Rejected)"]);
      });

      // ---- Cumulative created (unique form, based on Created Date) ----
      const createdD = parseDate(sorted[0]?.["Created Date"] || "");
      if (createdD && selectedDate && createdD.getTime() <= selectedDate.getTime()) {
        cumCreated += 1;
      }
      if (createdD && selectedDate && sameDay(createdD, selectedDate)) {
        createdOn += 1;
      }

      // ---- Cumulative approved / rejected (any level, Action Date <= selected) ----
      for (const e of sorted) {
        const actionD = parseDate(e["Action Date"] || "");
        const action = e["Action (Approved / Rejected)"] || "";
        const level = e["Action Level"] || "";

        if (actionD && selectedDate && actionD.getTime() <= selectedDate.getTime()) {
          if (action === "Approved") {
            cumAllAppr += 1;
            if (level === "Level 3") cumL3Only += 1;
          } else if (action === "Rejected") {
            cumAllRej += 1;
          }
        }

        // Track last activity date (only up to the selected date — the
        // summary shows the state "as of" the selected date, so future
        // activities should not appear)
        if (actionD && selectedDate && actionD.getTime() <= selectedDate.getTime()) {
          if (!lastActivityDate || actionD.getTime() > lastActivityDate.getTime()) {
            lastActivityDate = actionD;
          }
        }
      }

      // ---- Determine form state at the START of the selected date ----
      // Process all entries with date < selectedDateStr
      let state: FormState = "not_started";
      const beforeDate = sorted.filter((e) => entryDate(e) < selectedDateStr);
      for (const e of beforeDate) {
        state = applyAction(state, e["Action Level"] || "", e["Action (Approved / Rejected)"] || "");
      }

      // ---- Process events ON the selected date ----
      const onDate = sorted.filter((e) => entryDate(e) === selectedDateStr);

      if (onDate.length > 0) {
        // Events happened on this date — count them
        for (const e of onDate) {
          const level = e["Action Level"] || "";
          const action = e["Action (Approved / Rejected)"] || "";
          const act = action.toLowerCase();

          if (act.includes("submitted")) {
            if (level === "Level 1") l1p += 1;
            else if (level === "Level 2") l2p += 1;
            else if (level === "Level 3") l3p += 1;
          } else if (act === "approved") {
            if (level === "Level 1") l1a += 1;
            else if (level === "Level 2") l2a += 1;
            else if (level === "Level 3") l3a += 1;
          } else if (act === "rejected") {
            if (level === "Level 1") l1r += 1;
            else if (level === "Level 2") l2r += 1;
            else if (level === "Level 3") l3r += 1;
          }
        }
      } else {
        // No events on this date — the form is "In Progress" at its
        // current level (if any) on the selected date.
        if (state === "at_pmc") l1p += 1;
        else if (state === "at_pgmc") l2p += 1;
        else if (state === "at_apcrda") l3p += 1;
      }
    }

    const cumPending = cumCreated - cumL3Only;
    const isActive =
      createdOn || l1a || l1r || l1p || l2a || l2r || l2p || l3a || l3r || l3p;

    totals.created_on += createdOn;
    totals.l1a += l1a; totals.l1r += l1r; totals.l1p += l1p;
    totals.l2a += l2a; totals.l2r += l2r; totals.l2p += l2p;
    totals.l3a += l3a; totals.l3r += l3r; totals.l3p += l3p;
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

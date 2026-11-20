export interface Project {
  projectName: string;
  hod: string;
  contractor: string;
  pmc: string;
}

export interface EntryLogRow {
  "S.No": string;
  "Team Member": string;
  "Project Name": string;
  Category: string;
  "Sub-Category / Form Title": string;
  "Form ID": string;
  "Reporting Month": string;
  "Created Date": string;
  "Action Date": string;
  "Action Level": string;
  "Action (Approved / Rejected)": string;
  "Approval Work Flow": string;
  "Issues Raised": string;
  Remarks: string;
  [key: string]: string;
}

export interface SummaryRow {
  projectName: string;
  hod: string;
  contractor: string;
  pmc: string;
  createdOnDate: number;
  lvl1ApprOnDate: number;
  lvl1RejOnDate: number;
  lvl1ProgressOnDate: number;
  lvl2ApprOnDate: number;
  lvl2RejOnDate: number;
  lvl2ProgressOnDate: number;
  lvl3ApprOnDate: number;
  lvl3RejOnDate: number;
  lvl3ProgressOnDate: number;
  cumCreated: number;
  cumLvl3Appr: number;    // all approvals (PMC + PGMC + APCRDA)
  cumRejected: number;    // all rejections (PMC + PGMC + APCRDA)
  cumPending: number;
  lastActivityDate: string;
  todayActivityStatus: string;
}

export interface SummaryTotal {
  created_on: number;
  l1a: number;
  l1r: number;
  l1p: number;
  l2a: number;
  l2r: number;
  l2p: number;
  l3a: number;
  l3r: number;
  l3p: number;
  cum_created: number;
  cum_l3a: number;       // Level 3 (APCRDA) approved only — for KPI card
  cum_all_appr: number;  // All approvals (PMC + PGMC + APCRDA) — for table footer
  cum_all_rej: number;   // All rejections (PMC + PGMC + APCRDA) — for table footer
  cum_pending: number;
}

export interface ExcelData {
  projects: Project[];
  entryLogHeaders: string[];
  entries: EntryLogRow[];
  defaultDate: string;
  minDate: string;
  maxDate: string;
  summaryGroupHeaders: string[];
  summaryColumnHeaders: string[];
  entryLogTitle: string;
  summaryTitle: string;
}

// Computed summary result
export interface ComputedSummary {
  rows: SummaryRow[];
  total: SummaryTotal;
}

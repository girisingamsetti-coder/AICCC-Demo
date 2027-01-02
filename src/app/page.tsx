"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Clock, Eye, ShieldAlert } from "lucide-react";
import { SiteHeader } from "@/components/dashboard/site-header";
import { SidebarNav, SIDEBAR_ITEMS } from "@/components/dashboard/sidebar-nav";
import { SummaryView } from "@/components/dashboard/summary-view";
import { RfiChecklistView } from "@/components/dashboard/rfi-checklist-view";
import { CctvObservationsView } from "@/components/dashboard/cctv-observations-view";
import { CctvReportView } from "@/components/dashboard/cctv-report-view";
import { UsersSettingsView } from "@/components/dashboard/users-settings-view";
import { ThemeSettingsView } from "@/components/dashboard/theme-settings-view";
import { LoginScreen } from "@/components/dashboard/login-screen";
import {
  THEME_EVENT,
  THEME_STORAGE_KEY,
  applyTheme,
  loadTheme,
} from "@/lib/theme-context";
import {
  USERS_EVENT,
  USERS_STORAGE_KEY,
  buildDefaultUsers,
  canWriteItem,
  filterNavItems,
  findUserByName,
  getFirstAccessibleId,
  hasAccessToItem,
  loadUsers,
} from "@/lib/access-control";
import type { ExcelData, EntryLogRow } from "@/lib/types";

const AUTH_STORAGE_KEY = "aiccc_logged_in_user";
const ACTIVE_TAB_STORAGE_KEY = "aiccc_active_sidebar_id";
const STORAGE_EVENT = "aiccc-storage-change";

const emptySubscribe = () => () => { };

function subscribeToStorage(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(STORAGE_EVENT, callback);
  window.addEventListener(USERS_EVENT, callback);
  window.addEventListener(THEME_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(STORAGE_EVENT, callback);
    window.removeEventListener(USERS_EVENT, callback);
    window.removeEventListener(THEME_EVENT, callback);
  };
}

function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export default function Home() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [data, setData] = useState<ExcelData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [summaryDateFrom, setSummaryDateFrom] = useState("");
  const [summaryDateTo, setSummaryDateTo] = useState("");
  const [presentationVersion, setPresentationVersion] = useState(0);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Persist login session and active sidebar tab across hard refreshes without SSR mismatch
  const authReady = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const loggedInUser = useSyncExternalStore(
    subscribeToStorage,
    () => readStorage(AUTH_STORAGE_KEY),
    () => null
  );
  const activeSidebarId = useSyncExternalStore(
    subscribeToStorage,
    () => readStorage(ACTIVE_TAB_STORAGE_KEY) || "ens-dashboard",
    () => "ens-dashboard"
  );
  const usersRaw = useSyncExternalStore(
    subscribeToStorage,
    () => readStorage(USERS_STORAGE_KEY) || "",
    () => ""
  );
  const activeTheme = useSyncExternalStore(
    subscribeToStorage,
    () => {
      void readStorage(THEME_STORAGE_KEY);
      return loadTheme();
    },
    () => "apcrda" as const
  );

  const syncIframeTheme = (iframe: HTMLIFrameElement | null, theme: "apcrda" | "glass") => {
    try {
      const doc = iframe?.contentDocument;
      if (!doc || !doc.head) return;
      const existing = doc.getElementById("aiccc-glass-style");
      if (theme === "glass") {
        const style = (existing as HTMLStyleElement | null) ?? doc.createElement("style");
        style.id = "aiccc-glass-style";
        style.textContent = [
            "html,body{background:radial-gradient(circle at 12% 18%,rgba(236,72,153,.2),transparent 38%),radial-gradient(circle at 86% 12%,rgba(99,102,241,.22),transparent 40%),radial-gradient(circle at 52% 92%,rgba(20,184,166,.16),transparent 42%),linear-gradient(135deg,#F4EBFF 0%,#E6EEFF 50%,#FDECF4 100%)!important;background-attachment:fixed!important}",
            ".sheet-card,.tbl-block,.card,.panel,.bar,.tab-picker-btn,.tab-picker-menu,.kpi,.sec,.subbar,.filterbar,.slide{background:rgba(255,255,255,.64)!important;backdrop-filter:blur(16px) saturate(155%)!important;-webkit-backdrop-filter:blur(16px) saturate(155%)!important;border-color:rgba(255,255,255,.8)!important;box-shadow:0 8px 24px rgba(59,29,74,.07),inset 0 1px 0 rgba(255,255,255,.65)!important}",
            ".top{background:rgba(255,255,255,.54)!important;backdrop-filter:blur(16px)!important;-webkit-backdrop-filter:blur(16px)!important;border-color:rgba(255,255,255,.78)!important}",
            ".hero,.exp-btn,#tabs button[aria-selected='true'],.tab-picker-menu button[aria-selected='true'],table td.hdr-main,table td.i.hdr-main,table td.f.hdr-main,table th.hdr-main,table td.hdr-title,table td.i.hdr-title,table td.f.hdr-title,table th.hdr-title,.btn.solid,button.active,.tab.active,.tab[aria-selected='true']{background:linear-gradient(135deg,rgba(139,30,63,.93) 0%,rgba(102,20,45,.96) 100%)!important;backdrop-filter:blur(12px)!important;-webkit-backdrop-filter:blur(12px)!important;color:#fff!important;border-color:rgba(255,255,255,.22)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.18)!important}",
            ".tbl-head{background:rgba(255,255,255,.76)!important;border-bottom-color:rgba(255,255,255,.82)!important}",
            "#tabs button:not([aria-selected='true']),.tab-picker-menu button:not([aria-selected='true']){background:rgba(255,255,255,.72)!important;border-color:rgba(255,255,255,.85)!important;color:#5B141A!important}",
            "td.i:not(.hdr-main):not(.hdr-title):not(.hdr-sub):not(.hdr-role):not(.hdr-idx):not(.tot):not(.subtot),td.f:not(.hdr-main):not(.hdr-title):not(.hdr-sub):not(.hdr-role):not(.hdr-idx):not(.tot):not(.subtot){background:rgba(255,255,255,.54)!important}",
            "tr:hover td.i:not(.hdr-main):not(.hdr-title):not(.hdr-sub):not(.hdr-role):not(.hdr-idx):not(.tot):not(.subtot),tr:hover td.f:not(.hdr-main):not(.hdr-title):not(.hdr-sub):not(.hdr-role):not(.hdr-idx):not(.tot):not(.subtot){background:rgba(255,255,255,.86)!important}",
            "tfoot td,td.tot,td.i.tot,td.f.tot{background:rgba(245,226,233,.94)!important;color:#6E1631!important}",
            "td.subtot,td.i.subtot,td.f.subtot{background:rgba(250,240,236,.92)!important;color:#1F1A1C!important}",
            "td.sno{background:rgba(252,249,247,.88)!important;color:#6E5D61!important}",
            ".sticky-l1,.sticky-l2,.sticky-l3{backdrop-filter:blur(12px)!important}",
          ].join("\n");
        if (!existing) doc.head.appendChild(style);
      } else if (existing) {
        existing.remove();
      }
    } catch {
      // Ignore cross-origin iframe access errors
    }
  };

  useEffect(() => {
    applyTheme(activeTheme);
    syncIframeTheme(iframeRef.current, activeTheme);
  }, [activeTheme]);
  const managedUsers = useMemo(() => {
    void usersRaw;
    return typeof window === "undefined" ? buildDefaultUsers() : loadUsers();
  }, [usersRaw]);
  const currentUser = useMemo(
    () => findUserByName(loggedInUser, managedUsers),
    [loggedInUser, managedUsers]
  );
  const accessibleSidebarItems = useMemo(
    () => (currentUser ? filterNavItems(SIDEBAR_ITEMS, currentUser) : []),
    [currentUser]
  );
  const canAccessActive = hasAccessToItem(accessibleSidebarItems, activeSidebarId);
  const canWriteActive = canWriteItem(currentUser, activeSidebarId);
  const firstAccessibleId = getFirstAccessibleId(accessibleSidebarItems);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        const res = await fetch("/api/excel-data");
        if (!res.ok) throw new Error("Failed to load data");
        const json = await res.json();
        if (mounted && json.success) {
          setData(json.data);
          setSummaryDateFrom((prev) => prev || json.data.minDate || "");
          setSummaryDateTo((prev) => prev || json.data.maxDate || "");
        } else if (mounted) {
          setError(json.error || "Unknown error");
        }
      } catch (e) {
        if (mounted) setError(e instanceof Error ? e.message : "Unknown error");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const combinedEntries: EntryLogRow[] = useMemo(() => {
    return data?.entries ?? [];
  }, [data]);

  // Recalculate the date range to include locally added entries
  // so the Summary's date filter can cover them.
  const effectiveDateRange = useMemo(() => {
    const dates: string[] = [];
    for (const e of combinedEntries) {
      if (e["Created Date"]) dates.push(e["Created Date"]);
      if (e["Action Date"]) dates.push(e["Action Date"]);
    }
    dates.sort();
    const min = dates[0] || data?.minDate || "";
    const max = dates[dates.length - 1] || data?.maxDate || "";
    return { min, max };
  }, [combinedEntries, data]);

  // Use real today as the default selected date so entries added today
  // are immediately visible in the Summary without manual date changes.
  const todayStr = new Date().toISOString().slice(0, 10);

  function handleSidebarSelect(itemId: string) {
    if (
      itemId === "presentation-hcm" ||
      itemId === "presentation-mbook" ||
      itemId === "presentation-mbook-new"
    ) {
      setPresentationVersion(Date.now());
    }
    try {
      window.localStorage.setItem(ACTIVE_TAB_STORAGE_KEY, itemId);
      window.dispatchEvent(new Event(STORAGE_EVENT));
    } catch {
      // Ignore storage errors
    }
  }

  function handleLogin(userName: string) {
    try {
      window.localStorage.setItem(AUTH_STORAGE_KEY, userName);
      window.dispatchEvent(new Event(STORAGE_EVENT));
    } catch {
      // Ignore storage errors
    }
  }

  function handleLogout() {
    try {
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
      window.localStorage.removeItem(ACTIVE_TAB_STORAGE_KEY);
      window.dispatchEvent(new Event(STORAGE_EVENT));
    } catch {
      // Ignore storage errors
    }
  }

  const isEsDashboard = activeSidebarId === "ens-dashboard";
  const isEsRfi = activeSidebarId === "ens-rfi";
  const isCctv = activeSidebarId === "ground-obs-feed";
  const isCctvReport = activeSidebarId === "reports-cctv";
  const isSettingsUsers = activeSidebarId === "settings-users";
  const isSettingsTheme = activeSidebarId === "settings-theme";
  const isHcmPresentation = activeSidebarId === "presentation-hcm";
  const isMbookPresentation = activeSidebarId === "presentation-mbook";
  const isMbookNewPresentation = activeSidebarId === "presentation-mbook-new";
  const presentationHtmlPath = isHcmPresentation
    ? "/hcm-dashboard.html"
    : isMbookPresentation
      ? "/m-book.html"
      : isMbookNewPresentation
        ? "/mbook.html"
        : null;

  // Auto-reload the embedded Presentation iframe whenever its static HTML file changes on disk
  useEffect(() => {
    if (!presentationHtmlPath) return;
    let mounted = true;
    let baselineSig: string | null = null;

    const checkVersion = async () => {
      try {
        const res = await fetch(presentationHtmlPath, {
          method: "HEAD",
          cache: "no-store",
        });
        if (!mounted || !res.ok) return;
        const sig =
          res.headers.get("etag") ||
          res.headers.get("last-modified") ||
          res.headers.get("content-length");
        if (!sig) return;
        if (baselineSig === null) {
          baselineSig = sig;
        } else if (sig !== baselineSig) {
          baselineSig = sig;
          setPresentationVersion(Date.now());
        }
      } catch {
        // Ignore transient network errors while checking static HTML freshness
      }
    };

    checkVersion();
    const timer = window.setInterval(checkVersion, 3000);
    window.addEventListener("focus", checkVersion);
    return () => {
      mounted = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", checkVersion);
    };
  }, [presentationHtmlPath]);

  const selectedModuleLabel = useMemo(() => {
    function findLabel(
      items: typeof SIDEBAR_ITEMS,
      trail: string[] = []
    ): string | null {
      for (const item of items) {
        const nextTrail = [...trail, item.label];
        if (item.id === activeSidebarId) return nextTrail.join(" — ");
        if (item.children) {
          const nested = findLabel(item.children, nextTrail);
          if (nested) return nested;
        }
      }
      return null;
    }
    return findLabel(SIDEBAR_ITEMS) ?? "Module";
  }, [activeSidebarId]);

  // Wait for client session check before rendering LoginScreen to avoid flash on refresh
  if (!authReady) {
    return <div className="h-screen bg-[#F7F8FA]" />;
  }

  // Show login screen when not logged in
  if (!loggedInUser) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  return (
    <div className="app-shell flex h-screen flex-col overflow-hidden bg-[#F7F8FA]">
      {/* Header */}
      <div className="shrink-0">
        <SiteHeader
          loggedInUser={loggedInUser}
          onLogin={() => { }}
          onLogout={handleLogout}
          onToggleSidebar={() => setSidebarOpen((o) => !o)}
        />
      </div>

      {/* Body: Left Sidebar + Right Workspace */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <SidebarNav
          open={sidebarOpen}
          onExpand={() => setSidebarOpen(true)}
          onCloseMobile={() => setSidebarOpen(false)}
          activeItemId={activeSidebarId}
          onSelectItem={handleSidebarSelect}
          items={accessibleSidebarItems}
        />

        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          {canAccessActive && !canWriteActive && !isSettingsUsers && !isSettingsTheme && (
            <div className="flex shrink-0 items-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-1.5 text-[11px] font-medium text-amber-800">
              <Eye className="h-3.5 w-3.5 shrink-0" />
              <span>Read-only access for {selectedModuleLabel}. Editing actions are restricted.</span>
            </div>
          )}
          {/* Main content */}
          <main className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <div
              className={
                presentationHtmlPath && canAccessActive
                  ? "app-workspace relative min-h-0 flex-1 overflow-hidden bg-[#fbf8f5]"
                  : isSettingsUsers || isSettingsTheme
                    ? "app-workspace flex min-h-0 flex-1 flex-col overflow-hidden bg-[#FDF6F4] p-3 sm:p-4"
                    : isEsRfi || isEsDashboard
                      ? "app-workspace min-h-0 flex-1 overflow-y-auto bg-[#FDF6F4] p-4 sm:p-5"
                      : isCctv || isCctvReport
                        ? "app-workspace min-h-0 flex-1 overflow-y-auto bg-[#FFF9F6] p-3 sm:p-4"
                        : "app-workspace min-h-0 flex-1 overflow-y-auto bg-[#F1F4F7] p-4 sm:p-6"
              }
            >
              {!canAccessActive ? (
                <div className="grid min-h-[420px] place-items-center rounded-xl border border-rose-200 bg-white p-8 text-center shadow-sm">
                  <div className="max-w-md">
                    <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-[#FDF0F2] text-[#8B1E3F]">
                      <ShieldAlert className="h-6 w-6" />
                    </div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#8B1E3F]">
                      {selectedModuleLabel}
                    </p>
                    <h2 className="mt-1 text-2xl font-bold text-slate-800">
                      Access Restricted
                    </h2>
                    <p className="mt-2 text-xs text-slate-500">
                      Your account does not have permission to view this module.
                      Contact an administrator to request access.
                    </p>
                    {firstAccessibleId && (
                      <button
                        type="button"
                        onClick={() => handleSidebarSelect(firstAccessibleId)}
                        className="mt-5 inline-flex items-center rounded-lg bg-[#8B1E3F] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#7A1A37]"
                      >
                        Go to Allowed Module
                      </button>
                    )}
                  </div>
                </div>
              ) : isSettingsUsers ? (
                <UsersSettingsView
                  users={managedUsers}
                  canWrite={canWriteActive}
                  currentUserName={loggedInUser}
                />
              ) : isSettingsTheme ? (
                <ThemeSettingsView
                  activeTheme={activeTheme}
                  canWrite={canWriteActive}
                />
              ) : presentationHtmlPath ? (
                <iframe
                  ref={iframeRef}
                  key={`${activeSidebarId}-${presentationVersion}`}
                  src={
                    presentationVersion
                      ? `${presentationHtmlPath}?v=${presentationVersion}`
                      : presentationHtmlPath
                  }
                  title={
                    isMbookPresentation
                      ? "M-book – CE Wise Pending Bills"
                      : isMbookNewPresentation
                        ? "MBook – CE Wise Pending Bills"
                        : "HCM Review with Contractors – Dashboard"
                  }
                  className="absolute inset-0 block h-full w-full border-0 bg-[#fbf8f5]"
                  onLoad={(e) => {
                    syncIframeTheme(e.currentTarget, activeTheme);
                    if (!isHcmPresentation) return;
                    const doc = e.currentTarget.contentDocument;
                    if (!doc || doc.getElementById("aiccc-fit-style")) return;
                    const style = doc.createElement("style");
                    style.id = "aiccc-fit-style";
                    style.textContent =
                      ".top{padding:8px 14px 0}main{max-width:none;width:100%;padding:12px 14px 24px}";
                    doc.head?.appendChild(style);
                  }}
                />
              ) : error ? (
                <div className="grid min-h-[300px] place-items-center rounded-xl border border-red-200 bg-red-50 p-8 text-center">
                  <div>
                    <p className="text-sm font-semibold text-red-700">
                      Failed to load data
                    </p>
                    <p className="mt-1 text-xs text-red-500">{error}</p>
                  </div>
                </div>
              ) : isEsRfi ? (
                <RfiChecklistView />
              ) : isCctv ? (
                <CctvObservationsView />
              ) : isCctvReport ? (
                <CctvReportView />
              ) : !isEsDashboard ? (
                <div className="grid min-h-[420px] place-items-center rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
                  <div className="max-w-md">
                    <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-[#FDF0F2] text-[#8B1E3F]">
                      <Clock className="h-6 w-6" />
                    </div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#8B1E3F]">
                      {selectedModuleLabel}
                    </p>
                    <h2 className="mt-1 text-2xl font-bold text-slate-800">
                      Coming Soon
                    </h2>
                    <p className="mt-2 text-xs text-slate-500">
                      This section is currently under development and will be
                      available soon.
                    </p>
                    <button
                      type="button"
                      onClick={() => handleSidebarSelect("ens-dashboard")}
                      className="mt-5 inline-flex items-center rounded-lg bg-[#8B1E3F] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#7A1A37]"
                    >
                      Go to E&amp;S Dashboard
                    </button>
                  </div>
                </div>
              ) : data ? (
                <SummaryView
                  key="summary-loaded"
                  projects={data.projects}
                  entries={combinedEntries}
                  defaultDate={todayStr}
                  minDate={effectiveDateRange.min || data.minDate}
                  maxDate={effectiveDateRange.max || data.maxDate}
                  loading={loading}
                  dateFrom={summaryDateFrom}
                  dateTo={summaryDateTo}
                  onDateFromChange={setSummaryDateFrom}
                  onDateToChange={setSummaryDateTo}
                />
              ) : (
                <SummaryView
                  projects={[]}
                  entries={[]}
                  defaultDate=""
                  minDate=""
                  maxDate=""
                  loading={loading}
                />
              )}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}

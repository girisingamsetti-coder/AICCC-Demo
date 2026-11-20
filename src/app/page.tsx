"use client";

import { useEffect, useState } from "react";
import { SiteHeader } from "@/components/dashboard/site-header";
import { ModuleTabs, type MenuKey } from "@/components/dashboard/module-tabs";
import { SummaryView } from "@/components/dashboard/summary-view";
import { EntryLogView } from "@/components/dashboard/entrylog-view";
import { DashboardView } from "@/components/dashboard/dashboard-view";
import type { ExcelData } from "@/lib/types";

export default function Home() {
  const [active, setActive] = useState<MenuKey>("dashboard");
  const [data, setData] = useState<ExcelData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#F7F8FA]">
      {/* Header */}
      <div className="shrink-0">
        <SiteHeader />
      </div>

      {/* Horizontal module tabs */}
      <div className="shrink-0">
        <ModuleTabs active={active} onSelect={setActive} />
      </div>

      {/* Main content */}
      <main className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {/* Content area - dashboard scrolls within content area,
            summary & entry log use internal scroll (overflow hidden) */}
        <div
          className={
            active === "dashboard"
              ? "min-h-0 flex-1 overflow-y-auto p-4 sm:p-6"
              : "min-h-0 flex-1 overflow-hidden p-4 sm:p-6"
          }
        >
          {error ? (
            <div className="grid min-h-[300px] place-items-center rounded-xl border border-red-200 bg-red-50 p-8 text-center">
              <div>
                <p className="text-sm font-semibold text-red-700">
                  Failed to load data
                </p>
                <p className="mt-1 text-xs text-red-500">{error}</p>
              </div>
            </div>
          ) : active === "dashboard" ? (
            data ? (
              <DashboardView
                key={`dash-${data.defaultDate}`}
                projects={data.projects}
                entries={data.entries}
                defaultDate={data.defaultDate}
                minDate={data.minDate}
                maxDate={data.maxDate}
                loading={loading}
              />
            ) : (
              <DashboardView
                projects={[]}
                entries={[]}
                defaultDate=""
                minDate=""
                maxDate=""
                loading={loading}
              />
            )
          ) : active === "summary" ? (
            data ? (
              <SummaryView
                key={`sum-${data.defaultDate}`}
                projects={data.projects}
                entries={data.entries}
                defaultDate={data.defaultDate}
                minDate={data.minDate}
                maxDate={data.maxDate}
                loading={loading}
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
            )
          ) : data ? (
            <EntryLogView
              headers={data.entryLogHeaders}
              entries={data.entries}
              projects={data.projects}
              loading={loading}
            />
          ) : (
            <EntryLogView
              headers={[]}
              entries={[]}
              projects={[]}
              loading={loading}
            />
          )}
        </div>
      </main>

      {/* Sticky footer */}
      <footer className="shrink-0 border-t border-amber-100/60 bg-[#FDF6EE] px-4 py-2 text-center">
        <p className="text-[11px] font-medium text-[#8B1E3F]">
          Andhra Pradesh Capital Region Development Authority &middot; Amaravati
          Integrated Command &amp; Control Center (AICCC)
        </p>
        <p className="text-[10px] text-[#A0522D]">
          E&amp;S Forms Day-wise Project Tracker &middot; Internal Dashboard
        </p>
      </footer>
    </div>
  );
}

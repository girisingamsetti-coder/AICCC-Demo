"use client";

import { Check, Eye, Palette, Sparkles } from "lucide-react";
import { saveTheme, type AppTheme } from "@/lib/theme-context";
import { cn } from "@/lib/utils";

interface ThemeSettingsViewProps {
  activeTheme: AppTheme;
  canWrite: boolean;
}

interface ThemeOption {
  id: AppTheme;
  name: string;
  badge: string;
  description: string;
  highlights: string[];
}

const THEME_OPTIONS: ThemeOption[] = [
  {
    id: "apcrda",
    name: "APCRDA Theme",
    badge: "Default",
    description:
      "Classic official cream, maroon, and gold palette tailored for APCRDA executive dashboards.",
    highlights: [
      "Warm ivory header & maroon accent border",
      "Crisp solid white data cards",
      "High-contrast editorial tables",
    ],
  },
  {
    id: "glass",
    name: "Glassmorphism Theme",
    badge: "Modern",
    description:
      "Translucent frosted-glass surfaces layered over a soft ambient rose-indigo gradient canvas.",
    highlights: [
      "Frosted blur header, sidebar & panels",
      "Luminous translucent borders & shadows",
      "Soft ambient gradient backdrop",
    ],
  },
];

export function ThemeSettingsView({
  activeTheme,
  canWrite,
}: ThemeSettingsViewProps) {
  function handleSelect(theme: AppTheme) {
    if (!canWrite || theme === activeTheme) return;
    saveTheme(theme);
  }

  return (
    <div className="flex h-full min-h-0 w-full flex-col gap-4">
      {/* Header */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-xl border border-[#EADADA] bg-white px-5 py-3.5 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#FDF0F2] text-[#8B1E3F]">
            <Palette className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#6E1631]">
              Appearance &amp; Theme
            </h2>
            <p className="text-xs text-slate-500">
              Switch instantly between the official APCRDA theme and frosted
              Glassmorphism styling.
            </p>
          </div>
        </div>

        {!canWrite && (
          <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
            <Eye className="h-3.5 w-3.5" />
            Read Only Access
          </span>
        )}
      </div>

      {/* Theme Cards */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {THEME_OPTIONS.map((opt) => {
          const isActive = activeTheme === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              disabled={!canWrite}
              onClick={() => handleSelect(opt.id)}
              className={cn(
                "group flex flex-col overflow-hidden rounded-2xl border bg-white text-left shadow-sm transition",
                isActive
                  ? "border-[#8B1E3F] ring-2 ring-[#8B1E3F]/25 shadow-md"
                  : "border-[#EADADA] hover:border-[#8B1E3F]/45 hover:shadow-md",
                !canWrite && "cursor-not-allowed opacity-80"
              )}
            >
              {/* Visual Preview */}
              {opt.id === "apcrda" ? (
                <div className="relative h-44 w-full overflow-hidden border-b border-[#EADADA] bg-[#FDF6F4] p-3">
                  <div className="mb-2.5 flex h-9 items-center justify-between rounded-lg border-b-2 border-[#8B1E3F] bg-[linear-gradient(180deg,#FDF6EE_0%,#FBF0E2_100%)] px-3 shadow-sm">
                    <div className="h-4 w-4 rounded-full bg-[#C89B3C]" />
                    <div className="h-2.5 w-40 rounded-full bg-[#8B1E3F]" />
                    <div className="h-5 w-14 rounded-full bg-white shadow-sm" />
                  </div>
                  <div className="flex h-[106px] gap-2.5">
                    <div className="flex w-10 flex-col items-center gap-2 rounded-lg border border-[#EADADA] bg-[#FAF6F4] py-2.5">
                      <div className="h-5 w-5 rounded-md bg-[#8B1E3F]" />
                      <div className="h-4 w-4 rounded-md bg-[#E8D5D8]" />
                      <div className="h-4 w-4 rounded-md bg-[#E8D5D8]" />
                    </div>
                    <div className="grid flex-1 grid-cols-3 gap-2">
                      <div className="rounded-lg border border-[#EADADA] bg-white p-2 shadow-sm">
                        <div className="mb-1.5 h-2 w-10 rounded bg-[#8B1E3F]/30" />
                        <div className="h-4 w-12 rounded bg-[#8B1E3F]" />
                      </div>
                      <div className="rounded-lg border border-[#EADADA] bg-white p-2 shadow-sm">
                        <div className="mb-1.5 h-2 w-10 rounded bg-[#C89B3C]/40" />
                        <div className="h-4 w-12 rounded bg-[#C89B3C]" />
                      </div>
                      <div className="rounded-lg border border-[#EADADA] bg-white p-2 shadow-sm">
                        <div className="mb-1.5 h-2 w-10 rounded bg-emerald-200" />
                        <div className="h-4 w-12 rounded bg-emerald-600" />
                      </div>
                      <div className="col-span-3 rounded-lg border border-[#EADADA] bg-white p-2 shadow-sm">
                        <div className="mb-1.5 h-2.5 w-full rounded bg-[#8B1E3F]/85" />
                        <div className="mb-1 h-2 w-5/6 rounded bg-slate-200" />
                        <div className="h-2 w-2/3 rounded bg-slate-100" />
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="relative h-44 w-full overflow-hidden border-b border-white/60 bg-[radial-gradient(circle_at_12%_20%,rgba(236,72,153,0.28),transparent_42%),radial-gradient(circle_at_85%_15%,rgba(99,102,241,0.32),transparent_45%),radial-gradient(circle_at_55%_90%,rgba(20,184,166,0.24),transparent_45%),linear-gradient(135deg,#F3E8FF_0%,#E0E7FF_50%,#FCE7F3_100%)] p-3">
                  <div className="mb-2.5 flex h-9 items-center justify-between rounded-xl border border-white/70 bg-white/45 px-3 shadow-sm backdrop-blur-md">
                    <div className="h-4 w-4 rounded-full bg-white/80 ring-1 ring-white" />
                    <div className="h-2.5 w-40 rounded-full bg-[#6E1631]/80" />
                    <div className="h-5 w-14 rounded-full border border-white/80 bg-white/65" />
                  </div>
                  <div className="flex h-[106px] gap-2.5">
                    <div className="flex w-10 flex-col items-center gap-2 rounded-xl border border-white/70 bg-white/40 py-2.5 backdrop-blur-md">
                      <div className="h-5 w-5 rounded-md bg-[#8B1E3F]/85 shadow-sm" />
                      <div className="h-4 w-4 rounded-md bg-white/60" />
                      <div className="h-4 w-4 rounded-md bg-white/60" />
                    </div>
                    <div className="grid flex-1 grid-cols-3 gap-2">
                      <div className="rounded-xl border border-white/75 bg-white/45 p-2 shadow-sm backdrop-blur-md">
                        <div className="mb-1.5 h-2 w-10 rounded bg-[#8B1E3F]/30" />
                        <div className="h-4 w-12 rounded bg-[#8B1E3F]/85" />
                      </div>
                      <div className="rounded-xl border border-white/75 bg-white/45 p-2 shadow-sm backdrop-blur-md">
                        <div className="mb-1.5 h-2 w-10 rounded bg-indigo-300/70" />
                        <div className="h-4 w-12 rounded bg-indigo-600/80" />
                      </div>
                      <div className="rounded-xl border border-white/75 bg-white/45 p-2 shadow-sm backdrop-blur-md">
                        <div className="mb-1.5 h-2 w-10 rounded bg-teal-300/70" />
                        <div className="h-4 w-12 rounded bg-teal-600/80" />
                      </div>
                      <div className="col-span-3 rounded-xl border border-white/75 bg-white/45 p-2 shadow-sm backdrop-blur-md">
                        <div className="mb-1.5 h-2.5 w-full rounded bg-[#8B1E3F]/75" />
                        <div className="mb-1 h-2 w-5/6 rounded bg-white/70" />
                        <div className="h-2 w-2/3 rounded bg-white/55" />
                      </div>
                    </div>
                  </div>
                  <Sparkles className="absolute right-3 top-3 h-4 w-4 text-white/90" />
                </div>
              )}

              {/* Details */}
              <div className="flex flex-1 flex-col gap-2.5 p-5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-[#6E1631]">
                      {opt.name}
                    </h3>
                    <span className="rounded-full bg-[#F2E6E9] px-2 py-0.5 text-[10px] font-semibold text-[#8B1E3F]">
                      {opt.badge}
                    </span>
                  </div>
                  {isActive ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#8B1E3F] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                      <Check className="h-3 w-3" />
                      Active
                    </span>
                  ) : (
                    <span className="rounded-full border border-[#DEC9CE] px-2.5 py-0.5 text-[11px] font-semibold text-[#8B1E3F] transition group-hover:bg-[#FDF0F2]">
                      Apply
                    </span>
                  )}
                </div>

                <p className="text-xs leading-relaxed text-slate-600">
                  {opt.description}
                </p>

                <ul className="mt-auto space-y-1 pt-1">
                  {opt.highlights.map((h) => (
                    <li
                      key={h}
                      className="flex items-center gap-2 text-[11.5px] text-slate-600"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-[#8B1E3F]" />
                      {h}
                    </li>
                  ))}
                </ul>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

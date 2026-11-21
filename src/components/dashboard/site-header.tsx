"use client";

import { useState } from "react";
import { ChevronDown, UserCircle2, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";

// 15 team members who can log in
const TEAM_MEMBERS = [
  "Madhulika",
  "Srinivas",
  "Lakshmi",
  "Pradeep",
  "Venkatesh",
  "Anitha",
  "Ramesh",
  "Suresh",
  "Krishna",
  "Padma",
  "Nagaraju",
  "Deepika",
  "Rajesh",
  "Saritha",
  "Gopala",
];

export function SiteHeader() {
  const [loggedInUser, setLoggedInUser] = useState<string | null>(null);
  const [loginOpen, setLoginOpen] = useState(false);

  function handleLogin(name: string) {
    setLoggedInUser(name);
    setLoginOpen(false);
  }

  function handleLogout() {
    setLoggedInUser(null);
    setLoginOpen(false);
  }

  return (
    <header className="relative z-30 h-[64px] w-full border-b border-amber-100/60 bg-[linear-gradient(180deg,#FDF6EE_0%,#FBF0E2_100%)] shadow-sm">
      {/* Subtle skyline silhouette at bottom */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-6 opacity-20 bg-[linear-gradient(180deg,transparent,rgba(139,30,63,0.15))]"
      />

      <div className="relative flex h-full items-center gap-3 px-3 sm:px-4">
        {/* Emblem */}
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[radial-gradient(circle_at_30%_30%,#E8C76A,#B8860B_70%,#8B6914)] shadow ring-2 ring-[#8B1E3F]/15">
          <svg
            viewBox="0 0 24 24"
            className="h-6 w-6 text-[#3B5323]"
            fill="currentColor"
            aria-hidden
          >
            <path d="M12 2l2.4 4.8 5.3.8-3.85 3.75.9 5.3L12 19.2 7.25 16.7l.9-5.3L4.3 7.6l5.3-.8z" />
          </svg>
        </div>

        {/* Title */}
        <div className="min-w-0 flex-1 leading-tight">
          <h1
            className="truncate font-[family-name:var(--font-playfair)] text-[15px] font-bold tracking-tight text-[#8B1E3F] sm:text-[18px] lg:text-[20px]"
            title="Andhra Pradesh Capital Region Development Authority - AICCC"
          >
            Andhra Pradesh Capital Region Development Authority - AICCC
          </h1>
          <p className="hidden text-[10px] font-medium tracking-wide text-[#A0522D] sm:block">
            Amaravati Integrated Command &amp; Control Center
          </p>
        </div>

        {/* Login / User dropdown */}
        <div className="relative shrink-0">
          {loggedInUser ? (
            // Logged in — show user chip with dropdown
            <button
              onClick={() => setLoginOpen((o) => !o)}
              className="flex items-center gap-2 rounded-full border border-[#8B1E3F]/20 bg-white/90 px-3 py-1.5 text-xs font-semibold text-[#8B1E3F] shadow-sm transition hover:bg-white"
            >
              <span className="grid h-6 w-6 place-items-center rounded-full bg-[#8B1E3F] text-white">
                {loggedInUser.charAt(0).toUpperCase()}
              </span>
              <span className="hidden sm:inline">{loggedInUser}</span>
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
          ) : (
            // Not logged in — show Login button
            <button
              onClick={() => setLoginOpen((o) => !o)}
              className="flex items-center gap-1.5 rounded-lg bg-[#8B1E3F] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#7A1A37]"
            >
              <UserCircle2 className="h-4 w-4" />
              Login
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
          )}

          {/* Dropdown panel */}
          {loginOpen && (
            <>
              {/* Backdrop to close on outside click */}
              <div
                className="fixed inset-0 z-40"
                onClick={() => setLoginOpen(false)}
              />
              <div className="absolute right-0 top-full z-50 mt-1 w-56 rounded-lg border border-slate-200 bg-white p-2 shadow-lg">
                {loggedInUser && (
                  <>
                    <div className="border-b border-slate-100 px-2 pb-2 pt-1">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                        Signed in as
                      </p>
                      <p className="text-sm font-bold text-[#8B1E3F]">
                        {loggedInUser}
                      </p>
                    </div>
                    <button
                      onClick={handleLogout}
                      className="mt-1 flex w-full items-center gap-2 rounded-md px-2 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Logout
                    </button>
                    <div className="mt-1 border-t border-slate-100 pt-1">
                      <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                        Switch User
                      </p>
                    </div>
                  </>
                )}
                {/* Team member list */}
                <div className="max-h-[240px] overflow-y-auto">
                  {TEAM_MEMBERS.map((name) => (
                    <button
                      key={name}
                      onClick={() => handleLogin(name)}
                      className={cn(
                        "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-xs font-medium transition hover:bg-[#FDF6EE]",
                        loggedInUser === name
                          ? "bg-[#8B1E3F]/8 text-[#8B1E3F]"
                          : "text-slate-700"
                      )}
                    >
                      <span className="grid h-5 w-5 place-items-center rounded-full bg-slate-200 text-[10px] font-bold text-slate-600">
                        {name.charAt(0).toUpperCase()}
                      </span>
                      {name}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

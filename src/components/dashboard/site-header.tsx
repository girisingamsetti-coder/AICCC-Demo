"use client";

import { useState } from "react";
import { ChevronDown, UserCircle2, LogOut } from "lucide-react";

export function SiteHeader() {
  const [loggedInUser, setLoggedInUser] = useState<string | null>(null);
  const [loginOpen, setLoginOpen] = useState(false);

  function handleLogin() {
    setLoggedInUser("Madhulika");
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

        {/* Login / User area */}
        <div className="relative shrink-0">
          {loggedInUser ? (
            // Logged in — show user chip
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
              onClick={handleLogin}
              className="flex items-center gap-1.5 rounded-lg bg-[#8B1E3F] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#7A1A37]"
            >
              <UserCircle2 className="h-4 w-4" />
              Login
            </button>
          )}

          {/* Dropdown panel — only when logged in */}
          {loginOpen && loggedInUser && (
            <>
              {/* Backdrop to close on outside click */}
              <div
                className="fixed inset-0 z-40"
                onClick={() => setLoginOpen(false)}
              />
              {/* Small dropdown with just Logout at the bottom */}
              <div className="absolute right-0 top-full z-50 mt-1 w-40 rounded-lg border border-slate-200 bg-white p-2 shadow-lg">
                <button
                  onClick={handleLogout}
                  className="flex w-full items-center justify-end gap-2 rounded-md px-2 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                >
                  Logout
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

"use client";

import { useState } from "react";
import { Eye, EyeOff, Lock, Mail } from "lucide-react";

interface Props {
  onLogin: () => void;
}

export function LoginScreen({ onLogin }: Props) {
  const [showPassword, setShowPassword] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onLogin();
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[linear-gradient(180deg,#FDF6EE_0%,#FBF0E2_100%)] p-4">
      {/* Subtle skyline silhouette at bottom */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-24 opacity-10 bg-[linear-gradient(180deg,transparent,rgba(139,30,63,0.2))]"
      />

      <div className="relative w-full max-w-md">
        {/* Logo / Branding */}
        <div className="mb-6 flex flex-col items-center gap-2">
          <div className="grid h-16 w-16 place-items-center rounded-full bg-[radial-gradient(circle_at_30%_30%,#E8C76A,#B8860B_70%,#8B6914)] shadow-lg ring-2 ring-[#8B1E3F]/15">
            <svg
              viewBox="0 0 24 24"
              className="h-10 w-10 text-[#3B5323]"
              fill="currentColor"
              aria-hidden
            >
              <path d="M12 2l2.4 4.8 5.3.8-3.85 3.75.9 5.3L12 19.2 7.25 16.7l.9-5.3L4.3 7.6l5.3-.8z" />
            </svg>
          </div>
          <h1 className="font-[family-name:var(--font-playfair)] text-xl font-bold text-[#8B1E3F]">
            APCRDA - AICCC
          </h1>
          <p className="text-xs font-medium text-[#A0522D]">
            Amaravati Integrated Command &amp; Control Center
          </p>
        </div>

        {/* Login Card */}
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-amber-100/60 bg-white p-8 shadow-xl"
        >
          <h2 className="mb-6 text-center font-[family-name:var(--font-playfair)] text-lg font-bold text-[#8B1E3F]">
            WELCOME TO AICCC
          </h2>

          {/* Email */}
          <label className="mb-4 block">
            <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Email
            </span>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                value="user1@aiccc.live"
                readOnly
                className="h-11 w-full rounded-lg border border-slate-200 bg-slate-50 pl-10 pr-3 text-sm font-medium text-slate-700 outline-none"
              />
            </div>
          </label>

          {/* Password */}
          <label className="mb-6 block">
            <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Password
            </span>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type={showPassword ? "text" : "password"}
                defaultValue="aiccc2026"
                className="h-11 w-full rounded-lg border border-slate-200 bg-slate-50 pl-10 pr-10 text-sm font-medium text-slate-700 outline-none transition focus:border-[#8B1E3F] focus:bg-white focus:ring-2 focus:ring-[#8B1E3F]/10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-600"
                aria-label="Toggle password visibility"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </label>

          {/* Sign In button */}
          <button
            type="submit"
            className="flex h-11 w-full items-center justify-center rounded-lg bg-[#8B1E3F] text-sm font-bold text-white shadow-sm transition hover:bg-[#7A1A37]"
          >
            Sign In
          </button>
        </form>
      </div>
    </div>
  );
}

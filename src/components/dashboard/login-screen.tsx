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
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#FDF0DC]">
      {/* Faint repeating pattern background */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 80px 40px at 50% 50%, #8B1E3F 40%, transparent 41%)",
          backgroundSize: "120px 80px",
        }}
      />

      {/* ===== Top Header Strip ===== */}
      <div className="relative z-10 flex shrink-0 items-center justify-between border-b border-[#8B1E3F]/10 bg-white/80 px-6 py-2.5">
        {/* Left: CM photo placeholder */}
        <div className="flex items-center gap-3">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded bg-[#8B1E3F]/8 text-[9px] font-bold text-[#8B1E3F]/50">
            Photo
          </div>
          <div className="leading-tight">
            <p className="text-[10px] font-bold text-[#8B1E3F]">Sri Nara Chandrababu Naidu</p>
            <p className="text-[8px] text-slate-500">Hon'ble Chief Minister, Govt. of AP</p>
          </div>
        </div>

        {/* Center: APCRDA + AICCC + Emblem */}
        <div className="flex items-center gap-4">
          <div className="flex flex-col items-center">
            <div className="grid h-8 w-8 place-items-center rounded bg-[radial-gradient(circle_at_30%_30%,#E8C76A,#B8860B_70%,#8B6914)] shadow-sm">
              <svg viewBox="0 0 24 24" className="h-5 w-5 text-[#3B5323]" fill="currentColor" aria-hidden>
                <path d="M12 2l2.4 4.8 5.3.8-3.85 3.75.9 5.3L12 19.2 7.25 16.7l.9-5.3L4.3 7.6l5.3-.8z" />
              </svg>
            </div>
            <span className="text-[9px] font-bold text-[#8B1E3F]">APCRDA</span>
          </div>
          <span className="font-[family-name:var(--font-playfair)] text-2xl font-bold tracking-wide text-[#8B1E3F]">
            AICCC
          </span>
          <div className="grid h-8 w-8 place-items-center rounded-full border border-emerald-600/30 bg-emerald-50">
            <svg viewBox="0 0 24 24" className="h-5 w-5 text-emerald-700" fill="currentColor" aria-hidden>
              <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="2" />
              <path d="M12 6v6l4 2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
        </div>

        {/* Right: Minister photo placeholder */}
        <div className="flex items-center gap-3">
          <div className="text-right leading-tight">
            <p className="text-[10px] font-bold text-[#8B1E3F]">Sri Ponguru Narayana</p>
            <p className="text-[8px] text-slate-500">Hon'ble Minister for MA&amp;UD, Govt. of AP</p>
          </div>
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded bg-[#8B1E3F]/8 text-[9px] font-bold text-[#8B1E3F]/50">
            Photo
          </div>
        </div>
      </div>

      {/* Faint cityscape watermark under header */}
      <div
        aria-hidden
        className="pointer-events-none relative z-0 h-4 bg-[linear-gradient(180deg,transparent,rgba(139,30,63,0.06))]"
      />

      {/* ===== Main Content Area ===== */}
      <div className="relative z-10 flex flex-1 items-start justify-between px-8 pt-16">
        {/* Left: Amaravati branding */}
        <div className="mt-8 hidden flex-1 items-center justify-center md:flex">
          <div className="flex flex-col items-center gap-2">
            {/* Stylized "A" spire */}
            <div className="relative flex items-end gap-0">
              <svg viewBox="0 0 100 120" className="h-32 w-24">
                <path d="M50 5 L15 115 L30 115 L50 55 L70 115 L85 115 Z" fill="#8B1E3F" />
                <path d="M40 85 L60 85 L50 65 Z" fill="#FDF0DC" />
              </svg>
              <span className="font-[family-name:var(--font-playfair)] text-4xl font-bold italic text-[#8B1E3F]">
                maravati
              </span>
            </div>
            <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.3em] text-slate-500">
              The People's Capital
            </p>
          </div>
        </div>

        {/* Right: Login Card */}
        <div className="w-full max-w-sm shrink-0 md:w-auto">
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-amber-100/60 bg-white p-8 shadow-xl"
          >
            {/* Heading */}
            <div className="mb-6 text-center">
              <p className="font-[family-name:var(--font-playfair)] text-sm italic text-[#8B1E3F]">
                WELCOME TO
              </p>
              <p className="font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#8B1E3F]">
                AICCC
              </p>
            </div>

            {/* Email */}
            <label className="mb-4 block">
              <span className="mb-1 block text-xs font-bold text-[#8B1E3F]">
                Email
              </span>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  value="user1@aiccc.live"
                  readOnly
                  className="h-11 w-full rounded-lg border border-slate-200 bg-[#D6E6FA] pl-10 pr-3 text-sm font-medium text-slate-700 outline-none"
                />
              </div>
            </label>

            {/* Password */}
            <label className="mb-6 block">
              <span className="mb-1 block text-xs font-bold text-[#8B1E3F]">
                Password
              </span>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPassword ? "text" : "password"}
                  defaultValue="aiccc2026"
                  className="h-11 w-full rounded-lg border border-slate-200 bg-[#D6E6FA] pl-10 pr-10 text-sm font-medium text-slate-700 outline-none transition focus:border-[#8B1E3F] focus:bg-white focus:ring-2 focus:ring-[#8B1E3F]/10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-600"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </label>

            {/* Sign In */}
            <button
              type="submit"
              className="flex h-11 w-full items-center justify-center rounded-lg bg-[#8B1E3F] text-sm font-bold text-white shadow-sm transition hover:bg-[#7A1A37]"
            >
              Sign In
            </button>
          </form>
        </div>
      </div>

      {/* ===== Bottom Cityscape Strip ===== */}
      <div
        aria-hidden
        className="relative z-0 h-24 shrink-0 bg-[linear-gradient(180deg,transparent_0%,rgba(139,30,63,0.08)_20%,rgba(139,30,63,0.25)_100%)]"
      >
        <svg
          viewBox="0 0 1200 100"
          className="absolute bottom-0 left-0 h-full w-full"
          preserveAspectRatio="xMidYMax slice"
        >
          {/* Cityscape silhouettes */}
          <g fill="rgba(139,30,63,0.3)">
            {/* Left: Buddha statue */}
            <circle cx="60" cy="55" r="12" />
            <rect x="52" y="60" width="16" height="40" rx="4" />
            {/* Left buildings */}
            <rect x="90" y="50" width="20" height="50" />
            <rect x="115" y="40" width="25" height="60" />
            <rect x="145" y="55" width="18" height="45" />
            {/* Center spire */}
            <polygon points="220,15 210,100 230,100" />
            <rect x="215" y="25" width="10" height="75" />
            {/* Center buildings */}
            <rect x="250" y="45" width="30" height="55" />
            <rect x="285" y="35" width="22" height="65" />
            <rect x="312" y="50" width="28" height="50" />
            {/* Right buildings */}
            <rect x="350" y="40" width="25" height="60" />
            <rect x="380" y="55" width="20" height="45" />
            {/* Right: Wheel (Dharma Chakra) */}
            <circle cx="430" cy="50" r="15" fill="none" stroke="rgba(139,30,63,0.3)" strokeWidth="3" />
            <rect x="425" y="50" width="10" height="50" />
            {/* Right: Temple gopuram */}
            <polygon points="470,30 460,100 480,100" />
            <rect x="465" y="50" width="10" height="50" />
            {/* Right buildings */}
            <rect x="500" y="45" width="30" height="55" />
            <rect x="535" y="35" width="25" height="65" />
            <rect x="565" y="50" width="20" height="50" />
            {/* Far right statues */}
            <circle cx="610" cy="55" r="10" />
            <rect x="605" y="60" width="10" height="40" />
            {/* More buildings to fill width */}
            <rect x="640" y="45" width="30" height="55" />
            <rect x="675" y="38" width="22" height="62" />
            <rect x="702" y="50" width="28" height="50" />
            <rect x="740" y="42" width="25" height="58" />
            <rect x="770" y="55" width="20" height="45" />
            <rect x="800" y="40" width="30" height="60" />
            <rect x="835" y="48" width="22" height="52" />
            <rect x="865" y="35" width="28" height="65" />
            <rect x="900" y="50" width="20" height="50" />
            <rect x="930" y="45" width="30" height="55" />
            <rect x="965" y="38" width="22" height="62" />
            <rect x="995" y="50" width="28" height="50" />
            <rect x="1030" y="42" width="25" height="58" />
            <rect x="1060" y="55" width="20" height="45" />
            <rect x="1090" y="40" width="30" height="60" />
            <rect x="1125" y="48" width="22" height="52" />
            <rect x="1155" y="35" width="28" height="65" />
            <rect x="1190" y="50" width="10" height="50" />
          </g>
        </svg>
      </div>
    </div>
  );
}

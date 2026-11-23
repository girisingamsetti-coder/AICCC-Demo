"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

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
    <div className="relative flex min-h-screen flex-col overflow-hidden" style={{ background: "linear-gradient(180deg, #FDE8D0 0%, #FBE4CE 40%, #F9DDB8 100%)" }}>
      {/* ===== Faint petal pattern background ===== */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `radial-gradient(ellipse 18px 30px at center, transparent 55%, #9B1B30 56%, #9B1B30 62%, transparent 63%)`,
          backgroundSize: "50px 70px",
        }}
      />

      {/* ===== Top Header Strip — white with red bottom border ===== */}
      <div className="relative z-10 flex shrink-0 items-center justify-between border-b-2 border-[#9B1B30] bg-white px-4 py-1.5">
        {/* Left: CM banner image */}
        <img
          src="/cm-banner.png"
          alt="Sri Nara Chandrababu Naidu, Hon'ble Chief Minister"
          className="h-16 w-auto object-contain"
        />

        {/* Center: APCRDA logo + AICCC text + Government emblem */}
        <div className="flex items-center gap-6">
          {/* APCRDA dome emblem */}
          <div className="flex flex-col items-center">
            <div className="grid h-11 w-11 place-items-center rounded-full shadow-sm" style={{ background: "radial-gradient(circle, #E8C76A, #B8860B)" }}>
              <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="#3B5323" strokeWidth="1.5" aria-hidden>
                <path d="M4 18 Q12 4 20 18" fill="#3B5323" opacity="0.3" />
                <path d="M6 18 Q12 8 18 18" fill="#3B5323" opacity="0.5" />
                <line x1="12" y1="4" x2="12" y2="2" stroke="#3B5323" strokeWidth="1" />
                <circle cx="12" cy="2" r="1" fill="#3B5323" />
                <rect x="3" y="18" width="18" height="4" fill="#3B5323" opacity="0.4" />
              </svg>
            </div>
            <span className="mt-0.5 text-[11px] font-extrabold text-slate-800">APCRDA</span>
          </div>

          {/* AICCC wordmark */}
          <span className="font-bold" style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: "36px", color: "#9B1B30", letterSpacing: "3px" }}>
            AICCC
          </span>

          {/* Andhra Pradesh Government emblem */}
          <div className="grid h-11 w-11 place-items-center rounded-full border-2 border-emerald-700/30 bg-emerald-50">
            <svg viewBox="0 0 24 24" className="h-8 w-8" aria-hidden>
              <circle cx="12" cy="12" r="10" fill="none" stroke="#15803d" strokeWidth="1.5" />
              <path d="M7 13c2-3 5-4 5-4s3 1 5 4" fill="none" stroke="#15803d" strokeWidth="1" />
              <circle cx="12" cy="9" r="1.5" fill="#15803d" />
              <rect x="11" y="11" width="2" height="6" fill="#15803d" />
              <path d="M9 17 L15 17" stroke="#15803d" strokeWidth="1" />
            </svg>
          </div>
        </div>

        {/* Right: Minister banner image */}
        <img
          src="/minister-banner.png"
          alt="Sri Ponguru Narayana, Hon'ble Minister for MA&UD"
          className="h-16 w-auto object-contain"
        />
      </div>

      {/* ===== Main Content Area ===== */}
      <div className="relative z-10 flex flex-1 items-center justify-between px-8 py-2">
        {/* Left: Amaravati logo (uploaded image) */}
        <div className="hidden flex-1 items-center justify-center md:flex">
          <img
            src="/amaravati-logo.png"
            alt="Amaravati - The People's Capital"
            className="max-h-72 w-auto object-contain"
          />
        </div>

        {/* Right: Login Card */}
        <div className="w-full max-w-md shrink-0">
          <form onSubmit={handleSubmit} className="rounded-2xl p-10 shadow-2xl" style={{ background: "#FDF8F0" }}>
            <div className="mb-7 text-center">
              <p className="italic" style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: "19px", letterSpacing: "2px", color: "#9B1B30" }}>WELCOME TO</p>
              <p className="font-bold" style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: "34px", letterSpacing: "6px", color: "#9B1B30" }}>AICCC</p>
            </div>
            {/* Email */}
            <label className="mb-5 block">
              <span className="mb-2 block text-sm font-bold" style={{ color: "#9B1B30" }}>Email</span>
              <input type="email" value="user1@aiccc.live" readOnly className="w-full rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 outline-none transition focus:border-[#8B1E3F] focus:ring-2 focus:ring-[#8B1E3F]/10" style={{ height: "46px" }} />
            </label>
            {/* Password */}
            <label className="mb-7 block">
              <span className="mb-2 block text-sm font-bold" style={{ color: "#9B1B30" }}>Password</span>
              <div className="relative">
                <input type={showPassword ? "text" : "password"} defaultValue="aiccc2026" className="w-full rounded-lg border border-slate-200 bg-white px-4 pr-10 text-sm font-medium text-slate-700 outline-none transition focus:border-[#8B1E3F] focus:ring-2 focus:ring-[#8B1E3F]/10" style={{ height: "46px" }} />
                <button type="button" onClick={() => setShowPassword((s) => !s)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 transition hover:text-slate-700" aria-label="Toggle password visibility">
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </label>
            <button type="submit" className="flex w-full items-center justify-center rounded-lg text-sm font-semibold text-white shadow-md transition hover:opacity-90" style={{ height: "50px", background: "#A31546", borderRadius: "10px" }}>Sign In</button>
          </form>
        </div>
      </div>

      {/* ===== Bottom Cityscape (uploaded image) ===== */}
      <div className="relative z-0 shrink-0 overflow-hidden">
        <img
          src="/cityscape-banner.png"
          alt="Amaravati cityscape skyline"
          className="w-full object-cover"
          style={{ maxHeight: "200px", objectPosition: "bottom center" }}
        />
      </div>
    </div>
  );
}

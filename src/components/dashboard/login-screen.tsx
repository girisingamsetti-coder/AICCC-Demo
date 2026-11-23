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
    <div className="relative flex min-h-screen flex-col overflow-hidden" style={{ backgroundColor: "#FAE3C2" }}>
      {/* ===== Faint repeating petal/leaf pattern background ===== */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: `
            radial-gradient(ellipse 46px 120px at center, transparent 58%, rgba(214,160,90,0.18) 59%, rgba(214,160,90,0.18) 66%, transparent 67%)
          `,
          backgroundSize: "128px 240px",
          opacity: 0.7,
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: `
            radial-gradient(ellipse 46px 120px at center, transparent 58%, rgba(214,160,90,0.14) 59%, rgba(214,160,90,0.14) 66%, transparent 67%)
          `,
          backgroundSize: "128px 240px",
          backgroundPosition: "64px 120px",
        }}
      />

      {/* ===== Top Header Strip ===== */}
      <div
        className="relative z-10 flex shrink-0 items-center justify-between px-5 py-2.5"
        style={{
          background: "linear-gradient(90deg, #F7E9E2 0%, #FBF3E8 50%, #F7E9E2 100%)",
          borderBottom: "2px solid #9B1B30",
        }}
      >
        {/* Faint cityscape watermark at bottom of header */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-full opacity-[0.04]"
          style={{ background: "linear-gradient(180deg, transparent 60%, rgba(139,30,63,0.4))" }}
        />

        {/* Left: CM card */}
        <div className="relative flex items-center gap-3.5 rounded-lg bg-white px-3 py-2 shadow-sm">
          <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-lg bg-[#8B1E3F]/8">
            <svg viewBox="0 0 48 48" className="h-12 w-12">
              <circle cx="24" cy="16" r="7" fill="rgba(139,30,63,0.15)" />
              <path d="M10 42c0-8 6-14 14-14s14 6 14 14" fill="rgba(139,30,63,0.12)" />
            </svg>
          </div>
          <div className="leading-tight">
            <p className="text-[12px] font-bold" style={{ color: "#9B1B30" }}>Sri Nara Chandrababu Naidu</p>
            <p className="text-[10px] font-semibold text-slate-700">Hon'ble Chief Minister</p>
            <p className="text-[10px] font-semibold text-slate-700">Government of Andhra Pradesh</p>
          </div>
        </div>

        {/* Center: APCRDA + AICCC + Emblem */}
        <div className="relative flex items-center gap-8">
          {/* APCRDA */}
          <div className="flex flex-col items-center">
            <div className="grid h-12 w-12 place-items-center rounded-full shadow-sm ring-1 ring-[#8B1E3F]/20" style={{ background: "radial-gradient(circle, #E8C76A, #B8860B)" }}>
              <svg viewBox="0 0 24 24" className="h-7 w-7 text-[#3B5323]" fill="currentColor" aria-hidden>
                <path d="M12 2l2.4 4.8 5.3.8-3.85 3.75.9 5.3L12 19.2 7.25 16.7l.9-5.3L4.3 7.6l5.3-.8z" />
              </svg>
            </div>
            <span className="mt-0.5 text-[11px] font-extrabold text-slate-800">APCRDA</span>
            <div className="mt-0.5 h-0.5 w-full" style={{ background: "#9B1B30" }} />
          </div>

          {/* AICCC wordmark */}
          <span className="font-bold tracking-[3px]" style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: "34px", color: "#9B1B30" }}>
            AICCC
          </span>

          {/* State emblem */}
          <div className="grid h-12 w-12 place-items-center rounded-full border-2 border-emerald-700/30 bg-emerald-50">
            <svg viewBox="0 0 24 24" className="h-7 w-7" aria-hidden>
              <circle cx="12" cy="12" r="10" fill="none" stroke="#15803d" strokeWidth="1.5" />
              <path d="M12 7v5l3 2" fill="none" stroke="#15803d" strokeWidth="1.5" strokeLinecap="round" />
              <path d="M7 13c2-3 5-4 5-4s3 1 5 4" fill="none" stroke="#15803d" strokeWidth="1" />
            </svg>
          </div>
        </div>

        {/* Right: Minister card + font controls */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-3.5 rounded-lg bg-white px-3 py-2 shadow-sm">
            <div className="text-right leading-tight">
              <p className="text-[12px] font-bold" style={{ color: "#9B1B30" }}>Sri Ponguru Narayana</p>
              <p className="text-[10px] font-semibold text-slate-700">Hon'ble Minister for MA&amp;UD</p>
              <p className="text-[10px] font-semibold text-slate-700">Government of Andhra Pradesh</p>
            </div>
            <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-lg bg-[#8B1E3F]/8">
              <svg viewBox="0 0 48 48" className="h-12 w-12">
                <circle cx="24" cy="16" r="7" fill="rgba(139,30,63,0.15)" />
                <path d="M10 42c0-8 6-14 14-14s14 6 14 14" fill="rgba(139,30,63,0.12)" />
              </svg>
            </div>
          </div>
          {/* Font size controls */}
          <div className="flex items-center gap-1">
            <button className="grid h-7 w-7 place-items-center rounded border border-[#c9a05a] bg-[#FBF3E8] text-[11px] font-bold text-slate-500">A-</button>
            <button className="grid h-7 w-7 place-items-center rounded border border-[#c9a05a] bg-[#FBF3E8] text-[11px] font-bold text-slate-600">A</button>
            <button className="grid h-7 w-7 place-items-center rounded border border-[#c9a05a] bg-[#f7d9a0] text-[11px] font-bold text-[#9B1B30]">A+</button>
          </div>
        </div>
      </div>

      {/* ===== Main Content Area ===== */}
      <div className="relative z-10 flex flex-1 items-center justify-between px-8 py-4">
        {/* Left: Amaravati branding */}
        <div className="hidden flex-1 items-center justify-center md:flex">
          <div className="flex flex-col items-center gap-1">
            {/* Stylized "A" spire + maravati script */}
            <div className="flex items-end gap-0">
              <svg viewBox="0 0 140 160" className="h-40 w-32">
                <defs>
                  <linearGradient id="spireG" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#A8162B" />
                    <stop offset="70%" stopColor="#9B1B30" />
                    <stop offset="100%" stopColor="#7A0E22" />
                  </linearGradient>
                </defs>
                {/* Tall tapering spire forming "A" */}
                <path d="M70 5 L35 155 L52 155 L70 80 L88 155 L105 155 Z" fill="url(#spireG)" />
                {/* Inner cutout */}
                <path d="M62 110 L78 110 L70 88 Z" fill="#FAE3C2" />
                {/* Base flare */}
                <path d="M30 150 L110 150 L116 158 L24 158 Z" fill="#9B1B30" opacity="0.5" />
              </svg>
              {/* "maravati" script */}
              <span className="font-bold italic leading-none" style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: "52px", color: "#9B1B30" }}>
                maravati
              </span>
            </div>
            <p className="mt-2 text-[12px] font-semibold uppercase" style={{ letterSpacing: "0.4em", color: "#6E5548" }}>
              The People's Capital
            </p>
          </div>
        </div>

        {/* Right: Login Card */}
        <div className="w-full max-w-md shrink-0">
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl p-10 shadow-2xl"
            style={{ background: "#FDF8F0", border: "1px solid rgba(255,200,150,0.3)" }}
          >
            {/* Heading */}
            <div className="mb-7 text-center">
              <p className="italic" style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: "19px", letterSpacing: "2px", color: "#9B1B30" }}>
                WELCOME TO
              </p>
              <p className="font-bold" style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: "34px", letterSpacing: "6px", color: "#9B1B30" }}>
                AICCC
              </p>
            </div>

            {/* Email */}
            <label className="mb-5 block">
              <span className="mb-2 block text-sm font-bold" style={{ color: "#9B1B30" }}>
                Email
              </span>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  value="user1@aiccc.live"
                  readOnly
                  className="w-full rounded-lg border border-[#b9c8e6] pl-10 pr-3 text-sm font-medium text-slate-700 outline-none transition focus:border-[#8B1E3F] focus:ring-2 focus:ring-[#8B1E3F]/10"
                  style={{ height: "46px", background: "#DCE6F8" }}
                />
              </div>
            </label>

            {/* Password */}
            <label className="mb-7 block">
              <span className="mb-2 block text-sm font-bold" style={{ color: "#9B1B30" }}>
                Password
              </span>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPassword ? "text" : "password"}
                  defaultValue="aiccc2026"
                  className="w-full rounded-lg border border-[#b9c8e6] pl-10 pr-10 text-sm font-medium text-slate-700 outline-none transition focus:border-[#8B1E3F] focus:bg-white focus:ring-2 focus:ring-[#8B1E3F]/10"
                  style={{ height: "46px", background: "#DCE6F8" }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 transition hover:text-slate-700"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </label>

            {/* Sign In */}
            <button
              type="submit"
              className="flex w-full items-center justify-center rounded-lg text-sm font-semibold text-white shadow-md transition hover:opacity-90"
              style={{ height: "50px", background: "#A31546", borderRadius: "8px" }}
            >
              Sign In
            </button>
          </form>
        </div>
      </div>

      {/* ===== Bottom Cityscape — AI-generated image ===== */}
      <div className="relative z-0 h-32 shrink-0 overflow-hidden">
        {/* Sunrise glow above cityscape */}
        <div
          aria-hidden
          className="absolute inset-x-0 top-0 h-full"
          style={{
            background: "linear-gradient(180deg, transparent 0%, rgba(165,19,43,0.08) 30%, rgba(165,19,43,0.2) 70%, rgba(122,14,34,0.5) 100%)",
          }}
        />
        {/* Cityscape image */}
        { }
        <img
          src="/cityscape-silhouette.png"
          alt="Amaravati cityscape"
          className="absolute bottom-0 left-0 h-full w-full object-cover object-bottom opacity-90"
          style={{ filter: "hue-rotate(-5deg) saturate(1.2)" }}
        />
      </div>
    </div>
  );
}

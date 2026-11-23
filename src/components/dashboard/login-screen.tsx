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
      {/* ===== Very subtle small petal pattern ===== */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `radial-gradient(ellipse 18px 30px at center, transparent 55%, #9B1B30 56%, #9B1B30 62%, transparent 63%)`,
          backgroundSize: "50px 70px",
        }}
      />

      {/* ===== Top Header Strip — white with red border ===== */}
      <div className="relative z-10 flex shrink-0 items-center justify-between border-b-2 border-[#9B1B30] bg-white px-5 py-2">
        {/* Faint pink cityscape watermark at bottom of header */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-6 opacity-[0.08]">
          <svg viewBox="0 0 1200 24" className="h-full w-full" preserveAspectRatio="xMidYMax slice">
            <g fill="#9B1B30">
              {Array.from({ length: 60 }, (_, i) => {
                const x = i * 20;
                const h = 8 + ((i * 7) % 16);
                return <rect key={i} x={x} y={24 - h} width="16" height={h} />;
              })}
              <polygon points="300,2 296,24 304,24" />
              <polygon points="700,4 696,24 704,24" />
              <polygon points="500,6 497,24 503,24" />
            </g>
          </svg>
        </div>

        {/* Left: CM */}
        <div className="relative flex items-center gap-3">
          <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-lg" style={{ background: "rgba(139,30,63,0.05)" }}>
            <svg viewBox="0 0 48 48" className="h-12 w-12">
              <circle cx="24" cy="16" r="7" fill="rgba(139,30,63,0.12)" />
              <path d="M10 42c0-8 6-14 14-14s14 6 14 14" fill="rgba(139,30,63,0.1)" />
            </svg>
          </div>
          <div className="leading-tight">
            <p className="text-[13px] font-bold" style={{ color: "#9B1B30" }}>Sri Nara Chandrababu Naidu</p>
            <p className="text-[11px] font-semibold text-slate-700">Hon'ble Chief Minister</p>
            <p className="text-[11px] font-semibold text-slate-700">Government of Andhra Pradesh</p>
          </div>
        </div>

        {/* Center: APCRDA + AICCC + Emblem */}
        <div className="relative flex items-center gap-8">
          {/* APCRDA dome emblem */}
          <div className="flex flex-col items-center">
            <div className="grid h-12 w-12 place-items-center rounded-full shadow-sm" style={{ background: "radial-gradient(circle, #E8C76A, #B8860B)" }}>
              <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="#3B5323" strokeWidth="1.5" aria-hidden>
                {/* Dome shape */}
                <path d="M4 18 Q12 4 20 18" fill="#3B5323" opacity="0.3" />
                <path d="M6 18 Q12 8 18 18" fill="#3B5323" opacity="0.5" />
                <line x1="12" y1="4" x2="12" y2="2" stroke="#3B5323" strokeWidth="1" />
                <circle cx="12" cy="2" r="1" fill="#3B5323" />
                <rect x="3" y="18" width="18" height="4" fill="#3B5323" opacity="0.4" />
              </svg>
            </div>
            <span className="mt-0.5 text-[12px] font-extrabold text-slate-800">APCRDA</span>
          </div>

          {/* AICCC wordmark */}
          <span className="font-bold" style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: "36px", color: "#9B1B30", letterSpacing: "3px" }}>
            AICCC
          </span>

          {/* State emblem — no clock */}
          <div className="grid h-12 w-12 place-items-center rounded-full border-2 border-emerald-700/30 bg-emerald-50">
            <svg viewBox="0 0 24 24" className="h-8 w-8" aria-hidden>
              <circle cx="12" cy="12" r="10" fill="none" stroke="#15803d" strokeWidth="1.5" />
              <path d="M7 13c2-3 5-4 5-4s3 1 5 4" fill="none" stroke="#15803d" strokeWidth="1" />
              <circle cx="12" cy="9" r="1.5" fill="#15803d" />
              <rect x="11" y="11" width="2" height="6" fill="#15803d" />
              <path d="M9 17 L15 17" stroke="#15803d" strokeWidth="1" />
            </svg>
          </div>
        </div>

        {/* Right: Minister + font controls */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-3">
            <div className="text-right leading-tight">
              <p className="text-[13px] font-bold" style={{ color: "#9B1B30" }}>Sri Ponguru Narayana</p>
              <p className="text-[11px] font-semibold text-slate-700">Hon'ble Minister for MA&amp;UD</p>
              <p className="text-[11px] font-semibold text-slate-700">Government of Andhra Pradesh</p>
            </div>
            <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-lg" style={{ background: "rgba(139,30,63,0.05)" }}>
              <svg viewBox="0 0 48 48" className="h-12 w-12">
                <circle cx="24" cy="16" r="7" fill="rgba(139,30,63,0.12)" />
                <path d="M10 42c0-8 6-14 14-14s14 6 14 14" fill="rgba(139,30,63,0.1)" />
              </svg>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button className="grid h-7 w-7 place-items-center rounded border border-[#c9a05a] text-[11px] font-bold text-slate-500" style={{ background: "#FBF3E8" }}>A-</button>
            <button className="grid h-7 w-7 place-items-center rounded border border-[#c9a05a] text-[11px] font-bold text-slate-600" style={{ background: "#FBF3E8" }}>A</button>
            <button className="grid h-7 w-7 place-items-center rounded border border-[#c9a05a] text-[11px] font-bold text-white" style={{ background: "#9B1B30" }}>A+</button>
          </div>
        </div>
      </div>

      {/* ===== Main Content Area ===== */}
      <div className="relative z-10 flex flex-1 items-center justify-between px-8 py-2">
        {/* Left: Amaravati branding */}
        <div className="hidden flex-1 items-center justify-center md:flex">
          <div className="flex flex-col items-center gap-1">
            {/* Organic calligraphic "A" spire */}
            <div className="flex items-end gap-0">
              <svg viewBox="0 0 80 140" className="h-36 w-24">
                <defs>
                  <linearGradient id="spG" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#A8162B" />
                    <stop offset="50%" stopColor="#9B1B30" />
                    <stop offset="100%" stopColor="#7A0E22" />
                  </linearGradient>
                </defs>
                {/* Elegant organic spire — tapering with curves */}
                <path d="M40 3 C37 20 33 40 27 65 C22 85 17 110 12 135 L30 135 C33 120 35 105 38 90 C39 80 40 70 40 60 C40 70 41 80 42 90 C45 105 47 120 50 135 L68 135 C63 110 58 85 53 65 C47 40 43 20 40 3 Z" fill="url(#spG)" />
                {/* Inner organic cutout */}
                <path d="M36 105 C37 115 39 125 40 132 C41 125 43 115 44 105 C42 95 41 85 40 78 C39 85 38 95 36 105 Z" fill="#FDE8D0" opacity="0.95" />
              </svg>
              <span className="font-bold italic leading-none" style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: "50px", color: "#9B1B30" }}>
                maravati
              </span>
            </div>
            <p className="mt-1 text-[12px] font-semibold uppercase" style={{ letterSpacing: "0.4em", color: "#6E5548" }}>
              The People's Capital
            </p>
          </div>
        </div>

        {/* Right: Login Card */}
        <div className="w-full max-w-md shrink-0">
          <form onSubmit={handleSubmit} className="rounded-2xl p-10 shadow-2xl" style={{ background: "#FDF8F0" }}>
            <div className="mb-7 text-center">
              <p className="italic" style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: "19px", letterSpacing: "2px", color: "#9B1B30" }}>WELCOME TO</p>
              <p className="font-bold" style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: "34px", letterSpacing: "6px", color: "#9B1B30" }}>AICCC</p>
            </div>
            {/* Email — white input, no icon */}
            <label className="mb-5 block">
              <span className="mb-2 block text-sm font-bold" style={{ color: "#9B1B30" }}>Email</span>
              <input type="email" value="user1@aiccc.live" readOnly className="w-full rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 outline-none transition focus:border-[#8B1E3F] focus:ring-2 focus:ring-[#8B1E3F]/10" style={{ height: "46px" }} />
            </label>
            {/* Password — white input, eye toggle only */}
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

      {/* ===== Bottom Cityscape — taller, AI-generated ===== */}
      <div className="relative z-0 h-48 shrink-0 overflow-hidden">
        {/* Sunrise glow */}
        <div aria-hidden className="absolute inset-x-0 top-0 h-full" style={{ background: "linear-gradient(180deg, transparent 0%, rgba(165,19,43,0.05) 15%, rgba(165,19,43,0.12) 40%, rgba(165,19,43,0.25) 70%, rgba(122,14,34,0.5) 100%)" }} />
        {/* Cityscape image — full width, bottom aligned */}
        <img src="/cityscape-silhouette.png" alt="Amaravati cityscape" className="absolute bottom-0 left-0 h-full w-full" style={{ objectFit: "cover", objectPosition: "bottom center", filter: "sepia(0.2) hue-rotate(-8deg) saturate(1.3) brightness(0.75)" }} />
      </div>
    </div>
  );
}

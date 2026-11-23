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
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#FBE4D0]">
      {/* ===== Faint repeating petal/leaf pattern ===== */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.05]"
        style={{
          backgroundImage: `
            radial-gradient(ellipse 25px 50px at 50% 0%, #8B1E3F 40%, transparent 41%),
            radial-gradient(ellipse 25px 50px at 50% 100%, #8B1E3F 40%, transparent 41%)
          `,
          backgroundSize: "60px 80px",
          backgroundPosition: "0 0",
        }}
      />

      {/* ===== Top Header Strip ===== */}
      <div className="relative z-10 flex shrink-0 items-center justify-between border-b-2 border-[#8B1E3F] bg-[linear-gradient(90deg,#F7E9E2_0%,#FBEDE3_50%,#F7E9E2_100%)] px-4 py-2">
        {/* Faint cityscape watermark at bottom of header */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-6 opacity-[0.05] bg-[linear-gradient(180deg,transparent,rgba(139,30,63,0.4))]"
        />

        {/* Left: CM card */}
        <div className="relative flex items-center gap-3 rounded-lg bg-white/60 px-3 py-1.5 shadow-sm">
          <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-full bg-[#8B1E3F]/8">
            <svg viewBox="0 0 48 48" className="h-10 w-10">
              <circle cx="24" cy="16" r="7" fill="rgba(139,30,63,0.15)" />
              <path d="M10 42c0-8 6-14 14-14s14 6 14 14" fill="rgba(139,30,63,0.12)" />
            </svg>
          </div>
          <div className="leading-tight">
            <p className="text-[11px] font-bold text-[#9A1B3D]">Sri Nara Chandrababu Naidu</p>
            <p className="text-[9px] font-semibold text-slate-600">Hon'ble Chief Minister</p>
            <p className="text-[9px] font-semibold text-slate-600">Government of Andhra Pradesh</p>
          </div>
        </div>

        {/* Center: APCRDA + AICCC + Emblem */}
        <div className="relative flex items-center gap-5">
          {/* APCRDA */}
          <div className="flex flex-col items-center">
            <div className="grid h-10 w-10 place-items-center rounded-full bg-[radial-gradient(circle,#E8C76A,#B8860B)] shadow-sm ring-1 ring-[#8B1E3F]/20">
              <svg viewBox="0 0 24 24" className="h-6 w-6 text-[#3B5323]" fill="currentColor" aria-hidden>
                <path d="M12 2l2.4 4.8 5.3.8-3.85 3.75.9 5.3L12 19.2 7.25 16.7l.9-5.3L4.3 7.6l5.3-.8z" />
              </svg>
            </div>
            <span className="mt-0.5 text-[10px] font-bold text-slate-800">
              APCRDA
            </span>
            <div className="mt-0.5 h-0.5 w-full bg-[#8B1E3F]" />
          </div>

          {/* AICCC wordmark */}
          <span className="font-[family-name:var(--font-playfair)] text-3xl font-bold tracking-wide text-[#9A1B3D]">
            AICCC
          </span>

          {/* State emblem */}
          <div className="grid h-10 w-10 place-items-center rounded-full border-2 border-emerald-700/30 bg-emerald-50">
            <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden>
              <circle cx="12" cy="12" r="10" fill="none" stroke="#15803d" strokeWidth="1.5" />
              <path d="M12 7v5l3 2" fill="none" stroke="#15803d" strokeWidth="1.5" strokeLinecap="round" />
              <path d="M7 13c2-3 5-4 5-4s3 1 5 4" fill="none" stroke="#15803d" strokeWidth="1" />
            </svg>
          </div>
        </div>

        {/* Right: Minister card + font controls */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-3 rounded-lg bg-white/60 px-3 py-1.5 shadow-sm">
            <div className="text-right leading-tight">
              <p className="text-[11px] font-bold text-[#9A1B3D]">Sri Ponguru Narayana</p>
              <p className="text-[9px] font-semibold text-slate-600">Hon'ble Minister for MA&amp;UD</p>
              <p className="text-[9px] font-semibold text-slate-600">Government of Andhra Pradesh</p>
            </div>
            <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-full bg-[#8B1E3F]/8">
              <svg viewBox="0 0 48 48" className="h-10 w-10">
                <circle cx="24" cy="16" r="7" fill="rgba(139,30,63,0.15)" />
                <path d="M10 42c0-8 6-14 14-14s14 6 14 14" fill="rgba(139,30,63,0.12)" />
              </svg>
            </div>
          </div>
          {/* Font size controls */}
          <div className="flex items-center gap-0.5">
            <button className="grid h-7 w-7 place-items-center rounded text-[10px] font-bold text-slate-400">A-</button>
            <button className="grid h-7 w-7 place-items-center rounded bg-slate-200 text-[10px] font-bold text-slate-600">A</button>
            <button className="grid h-7 w-7 place-items-center rounded border border-[#8B1E3F] bg-[#8B1E3F] text-[10px] font-bold text-white">A+</button>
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
                    <stop offset="70%" stopColor="#8B1E3F" />
                    <stop offset="100%" stopColor="#7A0E22" />
                  </linearGradient>
                </defs>
                {/* Tall tapering spire forming "A" */}
                <path d="M70 5 L35 155 L52 155 L70 80 L88 155 L105 155 Z" fill="url(#spireG)" />
                {/* Inner cutout */}
                <path d="M62 110 L78 110 L70 88 Z" fill="#FBE4D0" />
                {/* Base flare */}
                <path d="M30 150 L110 150 L116 158 L24 158 Z" fill="#8B1E3F" opacity="0.6" />
              </svg>
              {/* "maravati" script */}
              <span className="font-[family-name:var(--font-playfair)] text-5xl font-bold italic leading-none text-[#9A1B3D]">
                maravati
              </span>
            </div>
            <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.4em] text-[#6E5548]">
              The People's Capital
            </p>
          </div>
        </div>

        {/* Right: Login Card */}
        <div className="w-full max-w-md shrink-0">
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-amber-100/40 bg-[#FFF5F0] p-8 shadow-2xl"
          >
            {/* Heading */}
            <div className="mb-6 text-center">
              <p className="font-[family-name:var(--font-playfair)] text-base italic text-[#9A1B3D]">
                WELCOME TO
              </p>
              <p className="font-[family-name:var(--font-playfair)] text-3xl font-bold tracking-wide text-[#9A1B3D]">
                AICCC
              </p>
            </div>

            {/* Email */}
            <label className="mb-4 block">
              <span className="mb-1 block text-sm font-bold text-[#9A1B3D]">
                Email
              </span>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  value="user1@aiccc.live"
                  readOnly
                  className="h-11 w-full rounded-lg border border-slate-200 bg-[#E8EEF9] pl-10 pr-3 text-sm font-medium text-slate-700 outline-none"
                />
              </div>
            </label>

            {/* Password */}
            <label className="mb-6 block">
              <span className="mb-1 block text-sm font-bold text-[#9A1B3D]">
                Password
              </span>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPassword ? "text" : "password"}
                  defaultValue="aiccc2026"
                  className="h-11 w-full rounded-lg border border-slate-200 bg-[#E8EEF9] pl-10 pr-10 text-sm font-medium text-slate-700 outline-none transition focus:border-[#8B1E3F] focus:bg-white focus:ring-2 focus:ring-[#8B1E3F]/10"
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
              className="flex h-11 w-full items-center justify-center rounded-lg bg-[#9E1946] text-sm font-bold text-white shadow-md transition hover:bg-[#8B1535]"
            >
              Sign In
            </button>
          </form>
        </div>
      </div>

      {/* ===== Bottom Cityscape Silhouette ===== */}
      <div className="relative z-0 h-32 shrink-0">
        <svg
          viewBox="0 0 1200 128"
          className="absolute bottom-0 left-0 h-full w-full"
          preserveAspectRatio="xMidYMax slice"
        >
          <defs>
            <linearGradient id="cGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(165,19,43,0.1)" />
              <stop offset="25%" stopColor="rgba(165,19,43,0.3)" />
              <stop offset="60%" stopColor="rgba(165,19,43,0.55)" />
              <stop offset="100%" stopColor="rgba(122,14,34,0.85)" />
            </linearGradient>
            <linearGradient id="spireG2" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(165,19,43,0.4)" />
              <stop offset="100%" stopColor="rgba(200,120,50,0.5)" />
            </linearGradient>
          </defs>

          {/* Ground line */}
          <rect x="0" y="120" width="1200" height="8" fill="url(#cGrad)" />

          {/* === 1. Standing man (far left) === */}
          <g fill="url(#cGrad)">
            <circle cx="30" cy="65" r="6" />
            <path d="M24 73 Q30 71 36 73 L34 105 Q30 108 26 105 Z" />
            <path d="M30 77 L45 65 L47 70 L32 82 Z" />
          </g>

          {/* === 2. Small buildings === */}
          <g fill="url(#cGrad)">
            <rect x="60" y="85" width="14" height="38" />
            <rect x="76" y="78" width="16" height="45" />
            <rect x="94" y="90" width="12" height="33" />
          </g>

          {/* === 3. Seated Buddha === */}
          <g fill="url(#cGrad)">
            <circle cx="125" cy="78" r="9" />
            <path d="M110 92 Q125 84 140 92 L137 110 Q125 114 113 110 Z" />
            <path d="M105 110 Q125 102 145 110 L143 118 Q125 121 107 118 Z" />
          </g>

          {/* === 4. Mid-rise buildings with antennae === */}
          <g fill="url(#cGrad)">
            <rect x="160" y="72" width="18" height="51" />
            <line x1="169" y1="72" x2="169" y2="62" stroke="url(#cGrad)" strokeWidth="1" />
            <rect x="180" y="82" width="14" height="41" />
            <rect x="196" y="68" width="20" height="55" />
            <line x1="206" y1="68" x2="206" y2="58" stroke="url(#cGrad)" strokeWidth="1" />
            <rect x="218" y="88" width="12" height="35" />
          </g>

          {/* === 5. Framed pyramid-topped tower === */}
          <g fill="url(#cGrad)">
            <rect x="240" y="75" width="24" height="48" />
            <polygon points="252,75 242,55 262,55" />
            <line x1="244" y1="80" x2="260" y2="80" stroke="rgba(251,228,208,0.2)" strokeWidth="0.5" />
            <line x1="244" y1="88" x2="260" y2="88" stroke="rgba(251,228,208,0.2)" strokeWidth="0.5" />
            <line x1="244" y1="96" x2="260" y2="96" stroke="rgba(251,228,208,0.2)" strokeWidth="0.5" />
          </g>

          {/* === 6. River bridge motif === */}
          <g stroke="rgba(165,19,43,0.15)" strokeWidth="1" fill="none">
            <line x1="270" y1="116" x2="340" y2="116" />
            <line x1="280" y1="112" x2="280" y2="120" />
            <line x1="300" y1="112" x2="300" y2="120" />
            <line x1="320" y1="112" x2="320" y2="120" />
          </g>

          {/* === 7. Downtown cluster === */}
          <g fill="url(#cGrad)">
            <rect x="350" y="60" width="20" height="63" />
            <rect x="372" y="72" width="16" height="51" />
            <rect x="390" y="55" width="22" height="68" />
            <rect x="414" y="68" width="18" height="55" />
            <rect x="434" y="82" width="14" height="41" />
          </g>

          {/* === 8. Central spire (Secretariat) === */}
          <g>
            {/* Tall needle */}
            <polygon points="480,5 476,120 484,120" fill="url(#spireG2)" />
            <polygon points="480,5 478,35 482,35" fill="rgba(200,120,50,0.6)" />
            {/* Lattice/fan base */}
            <path d="M460 90 Q480 70 500 90 L502 120 L458 120 Z" fill="url(#spireG2)" opacity="0.7" />
            {/* Radiating lines */}
            <line x1="480" y1="35" x2="465" y2="90" stroke="rgba(200,120,50,0.3)" strokeWidth="0.5" />
            <line x1="480" y1="35" x2="495" y2="90" stroke="rgba(200,120,50,0.3)" strokeWidth="0.5" />
            <line x1="480" y1="50" x2="470" y2="90" stroke="rgba(200,120,50,0.2)" strokeWidth="0.5" />
            <line x1="480" y1="50" x2="490" y2="90" stroke="rgba(200,120,50,0.2)" strokeWidth="0.5" />
            <line x1="480" y1="65" x2="475" y2="90" stroke="rgba(200,120,50,0.15)" strokeWidth="0.5" />
            <line x1="480" y1="65" x2="485" y2="90" stroke="rgba(200,120,50,0.15)" strokeWidth="0.5" />
          </g>

          {/* === 9. Glass pyramid building === */}
          <g fill="url(#cGrad)">
            <polygon points="530,120 540,75 560,75 570,120" />
            <line x1="535" y1="110" x2="565" y2="110" stroke="rgba(251,228,208,0.15)" strokeWidth="0.5" />
            <line x1="538" y1="100" x2="562" y2="100" stroke="rgba(251,228,208,0.15)" strokeWidth="0.5" />
            <line x1="542" y1="90" x2="558" y2="90" stroke="rgba(251,228,208,0.15)" strokeWidth="0.5" />
            <line x1="545" y1="85" x2="555" y2="85" stroke="rgba(251,228,208,0.15)" strokeWidth="0.5" />
          </g>

          {/* === 10. Man in suit (right of pyramid) === */}
          <g fill="url(#cGrad)">
            <circle cx="600" cy="68" r="7" />
            <path d="M594 76 Q600 74 606 76 L604 105 Q600 108 596 105 Z" />
            <path d="M600 80 L588 88 L590 92 L602 86 Z" />
          </g>

          {/* === 11. Large dome/circular building === */}
          <g>
            <ellipse cx="660" cy="100" rx="35" ry="20" fill="url(#cGrad)" />
            <path d="M625 100 Q660 60 695 100" fill="url(#cGrad)" opacity="0.8" />
            {/* Radial arch pattern */}
            <line x1="660" y1="80" x2="640" y2="100" stroke="rgba(251,228,208,0.12)" strokeWidth="0.5" />
            <line x1="660" y1="80" x2="680" y2="100" stroke="rgba(251,228,208,0.12)" strokeWidth="0.5" />
            <line x1="660" y1="85" x2="635" y2="100" stroke="rgba(251,228,208,0.1)" strokeWidth="0.5" />
            <line x1="660" y1="85" x2="685" y2="100" stroke="rgba(251,228,208,0.1)" strokeWidth="0.5" />
            <rect x="655" y="100" width="10" height="23" fill="url(#cGrad)" />
          </g>

          {/* === 12. Temple Gopuram === */}
          <g fill="url(#cGrad)">
            <rect x="720" y="105" width="40" height="18" />
            <polygon points="722,105 726,88 754,88 758,105" />
            <polygon points="726,88 730,76 750,76 754,88" />
            <polygon points="730,76 734,66 746,66 750,76" />
            <polygon points="734,66 738,58 742,58 746,66" />
            <polygon points="740,58 739,50 741,50" />
          </g>

          {/* === 13. Right skyscrapers === */}
          <g fill="url(#cGrad)">
            <rect x="775" y="62" width="18" height="61" />
            <rect x="795" y="52" width="16" height="71" />
            <rect x="813" y="72" width="14" height="51" />
            <rect x="829" y="60" width="20" height="63" />
            <rect x="851" y="78" width="12" height="45" />
            <rect x="865" y="65" width="16" height="58" />
            <rect x="883" y="55" width="18" height="68" />
            <rect x="903" y="75" width="14" height="48" />
            <rect x="919" y="68" width="18" height="55" />
            <rect x="939" y="58" width="16" height="65" />
            <rect x="957" y="72" width="14" height="51" />
            <rect x="973" y="62" width="18" height="61" />
            <rect x="993" y="78" width="12" height="45" />
            <rect x="1007" y="55" width="18" height="68" />
            <rect x="1027" y="68" width="14" height="55" />
            <rect x="1043" y="75" width="16" height="48" />
            <rect x="1061" y="60" width="18" height="63" />
            <rect x="1081" y="72" width="14" height="51" />
            <rect x="1097" y="65" width="16" height="58" />
            <rect x="1115" y="55" width="18" height="68" />
            <rect x="1135" y="78" width="12" height="45" />
            <rect x="1149" y="70" width="16" height="55" />
            <rect x="1167" y="62" width="18" height="63" />
            <rect x="1187" y="75" width="13" height="48" />
          </g>

          {/* === Bottom bridge/railing === */}
          <g stroke="rgba(165,19,43,0.12)" strokeWidth="1" fill="none">
            <line x1="0" y1="118" x2="1200" y2="118" />
          </g>
        </svg>
      </div>
    </div>
  );
}

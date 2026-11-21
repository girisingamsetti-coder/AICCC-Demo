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
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#F5DDB8]">
      {/* ===== Faint repeating concentric oval pattern ===== */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage: `
            radial-gradient(ellipse 30px 18px at 50% 50%, transparent 30%, #8B1E3F 31%, #8B1E3F 33%, transparent 34%),
            radial-gradient(ellipse 50px 30px at 50% 50%, transparent 40%, #8B1E3F 41%, #8B1E3F 43%, transparent 44%),
            radial-gradient(ellipse 70px 42px at 50% 50%, transparent 50%, #8B1E3F 51%, #8B1E3F 53%, transparent 54%)
          `,
          backgroundSize: "100px 70px",
          backgroundPosition: "0 0, 0 0, 0 0",
        }}
      />

      {/* ===== Top Header Strip ===== */}
      <div className="relative z-10 flex shrink-0 items-center justify-between border-b-2 border-[#8B1E3F]/30 bg-white/90 px-6 py-2.5">
        {/* Faint cityscape watermark behind header */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-full opacity-[0.04] bg-[linear-gradient(180deg,transparent_60%,rgba(139,30,63,0.3))]"
        />

        {/* Left: CM */}
        <div className="relative flex items-center gap-3">
          <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-lg bg-[#8B1E3F]/8">
            <svg viewBox="0 0 48 48" className="h-12 w-12">
              <circle cx="24" cy="18" r="8" fill="rgba(139,30,63,0.15)" />
              <path d="M10 42c0-8 6-14 14-14s14 6 14 14" fill="rgba(139,30,63,0.12)" />
            </svg>
          </div>
          <div className="leading-tight">
            <p className="text-[11px] font-bold text-[#8B1E3F]">Sri Nara Chandrababu Naidu</p>
            <p className="text-[9px] text-slate-600">Hon'ble Chief Minister</p>
            <p className="text-[9px] text-slate-600">Government of Andhra Pradesh</p>
          </div>
        </div>

        {/* Center: APCRDA + AICCC + Emblem */}
        <div className="relative flex items-center gap-5">
          <div className="flex flex-col items-center">
            <div className="grid h-10 w-10 place-items-center rounded bg-[radial-gradient(circle_at_30%_30%,#E8C76A,#B8860B_70%,#8B6914)] shadow-sm">
              <svg viewBox="0 0 24 24" className="h-6 w-6 text-[#3B5323]" fill="currentColor" aria-hidden>
                <path d="M12 2l2.4 4.8 5.3.8-3.85 3.75.9 5.3L12 19.2 7.25 16.7l.9-5.3L4.3 7.6l5.3-.8z" />
              </svg>
            </div>
            <span className="mt-0.5 text-[10px] font-bold tracking-wide text-[#8B1E3F]">APCRDA</span>
          </div>
          <span className="font-[family-name:var(--font-playfair)] text-3xl font-bold tracking-wide text-[#8B1E3F]">
            AICCC
          </span>
          <div className="grid h-10 w-10 place-items-center rounded-full border-2 border-emerald-700/30 bg-emerald-50">
            <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden>
              <circle cx="12" cy="12" r="10" fill="none" stroke="#15803d" strokeWidth="1.5" />
              <path d="M12 7v5l3 2" fill="none" stroke="#15803d" strokeWidth="1.5" strokeLinecap="round" />
              <path d="M8 12c1-2 3-3 4-3s3 1 4 3" fill="none" stroke="#15803d" strokeWidth="1" />
            </svg>
          </div>
        </div>

        {/* Right: Minister */}
        <div className="relative flex items-center gap-3">
          <div className="text-right leading-tight">
            <p className="text-[11px] font-bold text-[#8B1E3F]">Sri Ponguru Narayana</p>
            <p className="text-[9px] text-slate-600">Hon'ble Minister for MA&amp;UD</p>
            <p className="text-[9px] text-slate-600">Government of Andhra Pradesh</p>
          </div>
          <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-lg bg-[#8B1E3F]/8">
            <svg viewBox="0 0 48 48" className="h-12 w-12">
              <circle cx="24" cy="18" r="8" fill="rgba(139,30,63,0.15)" />
              <path d="M10 42c0-8 6-14 14-14s14 6 14 14" fill="rgba(139,30,63,0.12)" />
            </svg>
          </div>
        </div>
      </div>

      {/* ===== Main Content Area ===== */}
      <div className="relative z-10 flex flex-1 items-center justify-between px-8">
        {/* Left: Amaravati branding */}
        <div className="hidden flex-1 items-center justify-center md:flex">
          <div className="flex flex-col items-center gap-1">
            {/* Stylized "A" spire + maravati script */}
            <div className="flex items-end gap-0">
              {/* Tall maroon spire forming "A" */}
              <svg viewBox="0 0 120 140" className="h-36 w-28">
                <defs>
                  <linearGradient id="spireGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#8B1E3F" />
                    <stop offset="60%" stopColor="#8B1E3F" />
                    <stop offset="100%" stopColor="#6B1530" />
                  </linearGradient>
                </defs>
                {/* Main spire shape */}
                <path d="M60 5 L30 135 L48 135 L60 70 L72 135 L90 135 Z" fill="url(#spireGrad)" />
                {/* Inner triangle (negative space) */}
                <path d="M52 95 L68 95 L60 75 Z" fill="#F5DDB8" />
                {/* Base flare */}
                <path d="M25 130 L95 130 L100 138 L20 138 Z" fill="#8B1E3F" opacity="0.7" />
              </svg>
              {/* "maravati" script */}
              <span className="font-[family-name:var(--font-playfair)] text-5xl font-bold italic text-[#8B1E3F] leading-none">
                maravati
              </span>
            </div>
            <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.4em] text-[#6B1530]">
              The People's Capital
            </p>
          </div>
        </div>

        {/* Right: Login Card */}
        <div className="w-full max-w-sm shrink-0 md:w-auto">
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-amber-100/60 bg-white p-8 shadow-2xl"
          >
            {/* Heading */}
            <div className="mb-6 text-center">
              <p className="font-[family-name:var(--font-playfair)] text-sm italic text-[#8B1E3F]">
                WELCOME TO
              </p>
              <p className="font-[family-name:var(--font-playfair)] text-3xl font-bold text-[#8B1E3F]">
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
              className="flex h-11 w-full items-center justify-center rounded-lg bg-[#8B1E3F] text-sm font-bold text-white shadow-md transition hover:bg-[#7A1A37]"
            >
              Sign In
            </button>
          </form>
        </div>
      </div>

      {/* ===== Bottom Cityscape Silhouette Strip ===== */}
      <div className="relative z-0 h-32 shrink-0">
        <svg
          viewBox="0 0 1200 128"
          className="absolute bottom-0 left-0 h-full w-full"
          preserveAspectRatio="xMidYMax slice"
        >
          <defs>
            <linearGradient id="cityGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(139,30,63,0.15)" />
              <stop offset="30%" stopColor="rgba(139,30,63,0.35)" />
              <stop offset="70%" stopColor="rgba(139,30,63,0.6)" />
              <stop offset="100%" stopColor="rgba(107,21,48,0.85)" />
            </linearGradient>
            <linearGradient id="spireGrad2" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(139,30,63,0.3)" />
              <stop offset="100%" stopColor="rgba(200,120,50,0.5)" />
            </linearGradient>
          </defs>

          {/* Ground line */}
          <rect x="0" y="120" width="1200" height="8" fill="url(#cityGrad)" />

          {/* === Far left: Standing figure (statue) === */}
          <g fill="url(#cityGrad)">
            <circle cx="30" cy="70" r="6" />
            <path d="M24 78 Q30 76 36 78 L34 105 Q30 108 26 105 Z" />
            <path d="M30 82 L42 72 L44 78 L32 88 Z" />
          </g>

          {/* === Seated Buddha statue === */}
          <g fill="url(#cityGrad)">
            <circle cx="70" cy="75" r="10" />
            <path d="M55 90 Q70 82 85 90 L82 108 Q70 112 58 108 Z" />
            <path d="M50 108 Q70 100 90 108 L88 115 Q70 118 52 115 Z" />
          </g>

          {/* === Left buildings cluster === */}
          <g fill="url(#cityGrad)">
            <rect x="105" y="75" width="18" height="48" />
            <rect x="125" y="65" width="22" height="58" />
            <rect x="149" y="80" width="16" height="43" />
            <rect x="167" y="70" width="20" height="53" />
            <rect x="189" y="85" width="14" height="38" />
            {/* Cross-hatch texture on tallest */}
            <line x1="125" y1="68" x2="147" y2="68" stroke="rgba(245,221,184,0.15)" strokeWidth="0.5" />
            <line x1="125" y1="75" x2="147" y2="75" stroke="rgba(245,221,184,0.15)" strokeWidth="0.5" />
            <line x1="125" y1="82" x2="147" y2="82" stroke="rgba(245,221,184,0.15)" strokeWidth="0.5" />
            <line x1="125" y1="89" x2="147" y2="89" stroke="rgba(245,221,184,0.15)" strokeWidth="0.5" />
          </g>

          {/* === Mid-left skyscrapers === */}
          <g fill="url(#cityGrad)">
            <rect x="215" y="55" width="20" height="68" />
            <rect x="237" y="68" width="16" height="55" />
            <rect x="255" y="48" width="24" height="75" />
            <rect x="281" y="62" width="18" height="61" />
            <rect x="301" y="72" width="14" height="51" />
          </g>

          {/* === Center: Amaravati Secretariat Spire (dominant) === */}
          <g>
            {/* Tall needle spire */}
            <polygon points="350,10 346,120 354,120" fill="url(#spireGrad2)" />
            <polygon points="350,10 348,40 352,40" fill="rgba(200,120,50,0.6)" />
            {/* Flared base / dome lattice */}
            <path d="M330 95 Q350 75 370 95 L372 120 L328 120 Z" fill="url(#spireGrad2)" opacity="0.8" />
            {/* Radiating framework lines */}
            <line x1="350" y1="40" x2="335" y2="95" stroke="rgba(200,120,50,0.3)" strokeWidth="0.5" />
            <line x1="350" y1="40" x2="365" y2="95" stroke="rgba(200,120,50,0.3)" strokeWidth="0.5" />
            <line x1="350" y1="55" x2="340" y2="95" stroke="rgba(200,120,50,0.2)" strokeWidth="0.5" />
            <line x1="350" y1="55" x2="360" y2="95" stroke="rgba(200,120,50,0.2)" strokeWidth="0.5" />
            <line x1="350" y1="70" x2="345" y2="95" stroke="rgba(200,120,50,0.15)" strokeWidth="0.5" />
            <line x1="350" y1="70" x2="355" y2="95" stroke="rgba(200,120,50,0.15)" strokeWidth="0.5" />
          </g>

          {/* === Right of spire: buildings === */}
          <g fill="url(#cityGrad)">
            <rect x="380" y="62" width="22" height="61" />
            <rect x="404" y="75" width="16" height="48" />
            <rect x="422" y="68" width="20" height="55" />
            <rect x="444" y="82" width="14" height="41" />
          </g>

          {/* === Standing figure (statesman statue) === */}
          <g fill="url(#cityGrad)">
            <circle cx="478" cy="72" r="7" />
            <path d="M472 80 Q478 78 484 80 L482 105 Q478 108 474 105 Z" />
            <path d="M478 84 L466 92 L468 96 L480 90 Z" />
          </g>

          {/* === Dharma Chakra / Wheel structure === */}
          <g>
            <circle cx="520" cy="70" r="22" fill="none" stroke="url(#spireGrad2)" strokeWidth="3" />
            <circle cx="520" cy="70" r="18" fill="none" stroke="rgba(200,120,50,0.2)" strokeWidth="1" />
            {/* Spokes */}
            <line x1="520" y1="48" x2="520" y2="92" stroke="rgba(139,30,63,0.3)" strokeWidth="1" />
            <line x1="498" y1="70" x2="542" y2="70" stroke="rgba(139,30,63,0.3)" strokeWidth="1" />
            <line x1="505" y1="55" x2="535" y2="85" stroke="rgba(139,30,63,0.25)" strokeWidth="0.8" />
            <line x1="535" y1="55" x2="505" y2="85" stroke="rgba(139,30,63,0.25)" strokeWidth="0.8" />
            {/* Support pillar */}
            <rect x="517" y="92" width="6" height="31" fill="url(#cityGrad)" />
          </g>

          {/* === Temple Gopuram (tiered pyramidal) === */}
          <g fill="url(#cityGrad)">
            {/* Base */}
            <rect x="570" y="105" width="40" height="18" />
            {/* Tier 1 */}
            <polygon points="572,105 575,90 605,90 608,105" />
            {/* Tier 2 */}
            <polygon points="576,90 580,78 600,78 604,90" />
            {/* Tier 3 */}
            <polygon points="580,78 584,68 596,68 600,78" />
            {/* Tier 4 (top) */}
            <polygon points="584,68 588,60 592,60 596,68" />
            {/* Finial */}
            <polygon points="590,60 589,52 591,52" />
          </g>

          {/* === Right skyscrapers === */}
          <g fill="url(#cityGrad)">
            <rect x="620" y="65" width="20" height="58" />
            <rect x="642" y="55" width="18" height="68" />
            <rect x="662" y="72" width="16" height="51" />
            <rect x="680" y="62" width="22" height="61" />
            <rect x="704" y="78" width="14" height="45" />
            <rect x="720" y="68" width="18" height="55" />
            <rect x="740" y="58" width="20" height="65" />
            <rect x="762" y="75" width="16" height="48" />
            <rect x="780" y="65" width="22" height="58" />
            <rect x="804" y="50" width="18" height="73" />
            <rect x="824" y="72" width="14" height="51" />
            <rect x="840" y="62" width="20" height="61" />
            <rect x="862" y="78" width="16" height="45" />
            <rect x="880" y="55" width="22" height="68" />
            <rect x="904" y="68" width="18" height="55" />
            <rect x="924" y="75" width="14" height="48" />
            <rect x="940" y="60" width="20" height="63" />
            <rect x="962" y="72" width="16" height="51" />
            <rect x="980" y="65" width="18" height="58" />
            <rect x="1000" y="55" width="22" height="68" />
            <rect x="1024" y="78" width="14" height="45" />
            <rect x="1040" y="68" width="18" height="55" />
            <rect x="1060" y="62" width="20" height="61" />
            <rect x="1082" y="75" width="16" height="48" />
            <rect x="1100" y="58" width="18" height="65" />
            <rect x="1120" y="72" width="14" height="51" />
            <rect x="1138" y="65" width="20" height="58" />
            <rect x="1160" y="78" width="14" height="45" />
            <rect x="1178" y="70" width="22" height="53" />
          </g>

          {/* === Bottom bridge/truss structures === */}
          <g stroke="rgba(139,30,63,0.15)" strokeWidth="1" fill="none">
            <line x1="0" y1="118" x2="1200" y2="118" />
            <line x1="100" y1="116" x2="200" y2="116" stroke="rgba(139,30,63,0.1)" />
            <line x1="450" y1="116" x2="560" y2="116" stroke="rgba(139,30,63,0.1)" />
            <line x1="700" y1="116" x2="850" y2="116" stroke="rgba(139,30,63,0.1)" />
          </g>
        </svg>
      </div>
    </div>
  );
}

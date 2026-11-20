"use client";

export function SiteHeader() {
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
      </div>
    </header>
  );
}

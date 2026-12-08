"use client";

import { useState, useRef, useEffect } from "react";
import { ChevronDown, KeyRound, Check } from "lucide-react";

// ===== 15 Team Members =====
export const TEAM_MEMBERS = [
  "Pavani",
  "Madhulika",
  "Phani Priya",
  "Lokesh",
  "Bhargav",
  "Ramakanth",
  "Jashwanth",
  "Venkatesh",
  "Charan",
  "Deepak",
  "Naveen",
  "Seshagiri",
  "Hemanth",
  "Sri Harsha",
  "Bhanu",
];

export const DEFAULT_PASSWORD = "Admin@2026";

// Convert a name to email: "Phani Priya" -> "phanipriya@aiccc.live"
export function nameToEmail(name: string): string {
  return name.toLowerCase().replace(/\s+/g, "") + "@aiccc.live";
}

// Validate login credentials
export function validateLogin(email: string, password: string): string | null {
  const normalizedEmail = email.trim().toLowerCase();
  for (const member of TEAM_MEMBERS) {
    if (nameToEmail(member) === normalizedEmail && password === DEFAULT_PASSWORD) {
      return member; // return display name on success
    }
  }
  return null; // invalid
}

interface Props {
  onLogin: (userName: string) => void;
}

export function LoginScreen({ onLogin }: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [demoOpen, setDemoOpen] = useState(false);
  const demoRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (demoRef.current && !demoRef.current.contains(e.target as Node)) {
        setDemoOpen(false);
      }
    }
    if (demoOpen) {
      document.addEventListener("mousedown", handleOutsideClick);
      return () => document.removeEventListener("mousedown", handleOutsideClick);
    }
  }, [demoOpen]);

  function handleSelectDemoUser(member: string) {
    setEmail(nameToEmail(member));
    setPassword(DEFAULT_PASSWORD);
    setError("");
    setDemoOpen(false);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const userName = validateLogin(email, password);
    if (userName) {
      setError("");
      onLogin(userName);
    } else {
      setError("Invalid email or password. Use name@aiccc.live / Admin@2026");
    }
  }

  return (
    <div className="relative min-h-screen w-full overflow-hidden">
      {/* ===== Clean background (card removed) as full background ===== */}
      <img
        src="/login-bg-clean.png"
        alt="AICCC Login"
        className="absolute inset-0 h-full w-full object-cover object-top"
      />

      {/* ===== Login form overlaid on the right side ===== */}
      <div className="absolute right-[5%] top-[18%] z-10 w-[400px] max-w-[90vw]">
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl p-8"
          style={{
            background: "rgba(253, 248, 240, 0.98)",
            boxShadow: "0 6px 24px rgba(0,0,0,0.15)",
          }}
        >
          {/* Heading */}
          <div className="mb-6 text-center">
            <p
              className="italic"
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontSize: "19px",
                letterSpacing: "2px",
                color: "#9B1B30",
              }}
            >
              WELCOME TO
            </p>
            <p
              className="font-bold"
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontSize: "34px",
                letterSpacing: "6px",
                color: "#9B1B30",
              }}
            >
              AICCC
            </p>
          </div>

          {/* Email */}
          <label className="mb-4 block">
            <span
              className="mb-1.5 block text-sm font-bold"
              style={{ color: "#9B1B30" }}
            >
              Email
            </span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@aiccc.live"
              className="w-full rounded-lg border border-[#b9c8e6] px-4 text-sm font-medium text-slate-700 outline-none transition focus:border-[#8B1E3F] focus:ring-2 focus:ring-[#8B1E3F]/10"
              style={{ height: "44px", background: "#DCE6F8" }}
              required
            />
          </label>

          {/* Password */}
          <label className="mb-4 block">
            <span
              className="mb-1.5 block text-sm font-bold"
              style={{ color: "#9B1B30" }}
            >
              Password
            </span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full rounded-lg border border-[#b9c8e6] px-4 text-sm font-medium text-slate-700 outline-none transition focus:border-[#8B1E3F] focus:ring-2 focus:ring-[#8B1E3F]/10"
              style={{ height: "44px", background: "#DCE6F8" }}
              required
            />
          </label>

          {/* Error message */}
          {error && (
            <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-600">
              {error}
            </p>
          )}

          {/* Sign In */}
          <button
            type="submit"
            className="flex w-full items-center justify-center rounded-lg text-sm font-semibold text-white shadow-md transition hover:opacity-90"
            style={{ height: "48px", background: "#A31546", borderRadius: "8px" }}
          >
            Sign In
          </button>

          {/* Demo Credentials Dropdown */}
          <div ref={demoRef} className="relative mt-3">
            <button
              type="button"
              onClick={() => setDemoOpen((o) => !o)}
              aria-expanded={demoOpen}
              className="flex h-10 w-full items-center justify-between rounded-lg border border-[#9B1B30]/25 bg-white/80 px-3.5 text-xs font-semibold text-[#9B1B30] transition hover:border-[#9B1B30]/50 hover:bg-white"
            >
              <span className="flex items-center gap-2">
                <KeyRound className="h-3.5 w-3.5" />
                Demo Credentials
              </span>
              <ChevronDown
                className={`h-4 w-4 transition-transform ${
                  demoOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {demoOpen && (
              <div className="absolute left-0 right-0 top-full z-30 mt-1.5 overflow-hidden rounded-xl border border-[#9B1B30]/20 bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-100 bg-[#FDF6EE] px-3 py-2 text-[11px]">
                  <span className="font-semibold text-[#9B1B30]">
                    Select a demo user
                  </span>
                  <span className="font-mono text-[10px] text-slate-600">
                    Pass: {DEFAULT_PASSWORD}
                  </span>
                </div>
                <div className="max-h-48 overflow-y-auto py-1">
                  {TEAM_MEMBERS.map((member) => {
                    const memberEmail = nameToEmail(member);
                    const isSelected =
                      email.trim().toLowerCase() === memberEmail;
                    return (
                      <button
                        key={member}
                        type="button"
                        onClick={() => handleSelectDemoUser(member)}
                        className="flex w-full items-center justify-between px-3 py-2 text-left text-xs transition hover:bg-[#FDF6EE]"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-800">
                            {member}
                          </p>
                          <p className="truncate font-mono text-[10px] text-slate-500">
                            {memberEmail}
                          </p>
                        </div>
                        {isSelected && (
                          <Check className="h-3.5 w-3.5 shrink-0 text-[#9B1B30]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

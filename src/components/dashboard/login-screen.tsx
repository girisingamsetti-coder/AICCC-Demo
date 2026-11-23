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
    <div className="relative min-h-screen w-full overflow-hidden">
      {/* ===== Exact screenshot as full background ===== */}
      <img
        src="/login-bg.png"
        alt="AICCC Login"
        className="absolute inset-0 h-full w-full object-cover object-top"
      />

      {/* ===== Login form overlaid on the right side ===== */}
      {/* The login card in the screenshot is positioned on the right side.
          We overlay a functional form on top of the background image's
          login card area so the user can interact with it. */}
      <div className="absolute right-[8%] top-[20%] z-10 w-[400px] max-w-[90vw]">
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
              value="user1@aiccc.live"
              readOnly
              className="w-full rounded-lg border border-[#b9c8e6] px-4 text-sm font-medium text-slate-700 outline-none transition focus:border-[#8B1E3F] focus:ring-2 focus:ring-[#8B1E3F]/10"
              style={{ height: "44px", background: "#DCE6F8" }}
            />
          </label>

          {/* Password */}
          <label className="mb-6 block">
            <span
              className="mb-1.5 block text-sm font-bold"
              style={{ color: "#9B1B30" }}
            >
              Password
            </span>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                defaultValue="aiccc2026"
                className="w-full rounded-lg border border-[#b9c8e6] px-4 pr-10 text-sm font-medium text-slate-700 outline-none transition focus:border-[#8B1E3F] focus:ring-2 focus:ring-[#8B1E3F]/10"
                style={{ height: "44px", background: "#DCE6F8" }}
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 transition hover:text-slate-700"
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

          {/* Sign In */}
          <button
            type="submit"
            className="flex w-full items-center justify-center rounded-lg text-sm font-semibold text-white shadow-md transition hover:opacity-90"
            style={{ height: "48px", background: "#A31546", borderRadius: "8px" }}
          >
            Sign In
          </button>
        </form>
      </div>
    </div>
  );
}

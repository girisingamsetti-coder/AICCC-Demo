"use client";

import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import {
  ChevronDown,
  UserCircle2,
  LogOut,
  UserPen,
  KeyRound,
  X,
  Check,
  Info,
  Clock,
  Menu,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

interface Props {
  loggedInUser: string | null;
  onLogin: () => void;
  onLogout: () => void;
  onToggleSidebar?: () => void;
}

export function SiteHeader({
  loggedInUser,
  onLogin,
  onLogout,
  onToggleSidebar,
}: Props) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [showUpdateProfile, setShowUpdateProfile] = useState(false);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [dropdownPos, setDropdownPos] = useState<{ top: number; right: number }>({ top: 0, right: 0 });
  const btnRef = useRef<HTMLButtonElement>(null);

  // ===== Profile data state — persists across modal open/close =====
  // Initialize from the logged-in user's name (split into first/last)
  const [profileData, setProfileData] = useState(() => {
    if (!loggedInUser) return { firstName: "", lastName: "", mobile: "" };
    const parts = loggedInUser.trim().split(/\s+/);
    return {
      firstName: parts[0] || "",
      lastName: parts.slice(1).join(" ") || "",
      mobile: "",
    };
  });

  // Display name shown in header (uses updated profile data if available)
  const displayName = [profileData.firstName, profileData.lastName].filter(Boolean).join(" ") || loggedInUser || "";
  // Email derived from the original login name (not changeable)
  const userEmail = (loggedInUser || "").toLowerCase().replace(/\s+/g, "") + "@aiccc.live";

  function handleUpdateProfileSubmit(e: React.FormEvent) {
    e.preventDefault();
    // Save the form data to state — it persists when modal reopens
    setShowUpdateProfile(false);
  }

  // Calculate dropdown position from the button's bounding rect
  useEffect(() => {
    if (dropdownOpen && btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      setDropdownPos({ top: rect.bottom + 4, right: window.innerWidth - rect.right });
    }
  }, [dropdownOpen]);

  function handleLogoutClick() {
    setDropdownOpen(false);
    onLogout();
  }

  function handleUpdateProfileClick() {
    setDropdownOpen(false);
    setShowUpdateProfile(true);
  }

  function handleChangePasswordClick() {
    setDropdownOpen(false);
    setShowChangePassword(true);
  }

  return (
    <>
      <header className="relative z-30 h-[64px] w-full border-b-2 border-[#8B1E3F] bg-[linear-gradient(180deg,#FDF6EE_0%,#FBF0E2_100%)] shadow-sm">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-6 opacity-20 bg-[linear-gradient(180deg,transparent,rgba(139,30,63,0.15))]"
        />

        <div className={`relative flex h-full items-center justify-between ${onToggleSidebar ? "pl-0 pr-3 sm:pr-4" : "px-3 sm:px-4"}`}>
          {onToggleSidebar ? (
            <div className="relative z-10 flex w-[62px] shrink-0 items-center justify-center">
              <button
                type="button"
                onClick={onToggleSidebar}
                aria-label="Toggle navigation menu"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-[#8B1E3F] transition hover:bg-[#8B1E3F]/10"
              >
                <Menu strokeWidth={2.75} className="h-5 w-5" />
              </button>
            </div>
          ) : (
            <div />
          )}

          {/* True Viewport-Centered Brand: Left Logo | Exact Center Title | Right Logo */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-[72px] sm:px-[180px]">
            <div className="grid w-full max-w-full grid-cols-[1fr_auto_1fr] items-center gap-2.5 sm:gap-4">
              <img
                src="/header-ap-emblem.png"
                alt="Government of Andhra Pradesh"
                className="h-10 w-10 shrink-0 justify-self-end object-contain sm:h-12 sm:w-12"
              />
              <div className="min-w-0 text-center leading-tight">
                <h1 className="truncate text-[15px] font-bold tracking-tight text-[#8B1E3F] sm:text-[19px] lg:text-[22px]">
                  Amaravati Integrated Command &amp; Control Centre
                </h1>
                <p className="hidden text-[10px] font-medium tracking-wide text-[#A0522D] sm:block">
                  Andhra Pradesh Capital Region Development Authority
                </p>
              </div>
              <img
                src="/header-amaravati.png"
                alt="Amaravati"
                className="h-7 w-auto shrink-0 justify-self-start object-contain sm:h-9"
              />
            </div>
          </div>

          {/* User area */}
          <div className="relative z-10 shrink-0">
            {loggedInUser ? (
              <button
                ref={btnRef}
                onClick={() => setDropdownOpen((o) => !o)}
                className="flex items-center gap-2 rounded-full bg-white px-3.5 py-2 text-sm font-bold text-[#8B1E3F] shadow-sm transition hover:bg-[#FFF9F6]"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-6 w-6 shrink-0"
                  aria-hidden
                >
                  <circle cx="12" cy="12" r="12" fill="#8B1E3F" />
                  <circle cx="12" cy="9" r="3.6" fill="#FFFFFF" />
                  <path
                    d="M5.6 19.2c1.2-3.1 3.7-4.8 6.4-4.8s5.2 1.7 6.4 4.8A10 10 0 0 1 12 21.5a10 10 0 0 1-6.4-2.3Z"
                    fill="#FFFFFF"
                  />
                </svg>
                <span className="hidden font-bold sm:inline">{displayName}</span>
              </button>
            ) : (
              <button
                onClick={onLogin}
                className="flex items-center gap-1.5 rounded-lg bg-[#8B1E3F] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#7A1A37]"
              >
                <UserCircle2 className="h-4 w-4" />
                Login
              </button>
            )}

            {/* Profile dropdown — rendered via Portal at body level so it
                floats above ALL content (not trapped in header's stacking
                context) */}
            {dropdownOpen && loggedInUser && typeof document !== "undefined" &&
              createPortal(
                <>
                  {/* Backdrop */}
                  <div
                    className="fixed inset-0 z-[9998]"
                    onClick={() => setDropdownOpen(false)}
                  />
                  {/* Dropdown panel positioned relative to the button */}
                  <div
                    className="fixed z-[9999] w-72 rounded-xl border-2 border-[#8B1E3F]/15 bg-white shadow-2xl overflow-hidden"
                    style={{ top: `${dropdownPos.top}px`, right: `${dropdownPos.right}px` }}
                  >
                    {/* User info card */}
                    <div className="flex items-center gap-3 border-b border-slate-100 bg-[#EFF6FF] p-4">
                      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#8B1E3F] text-white">
                        <UserCircle2 className="h-6 w-6" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-slate-800">{displayName}</p>
                        <p className="truncate text-xs text-slate-500">{userEmail}</p>
                        <div className="mt-1 flex items-center gap-1">
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-semibold text-emerald-700">
                            <Clock className="h-2.5 w-2.5" />
                            Last Login: {new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}, {new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Menu rows */}
                    <div className="p-2">
                      {/* Update Profile */}
                      <button
                        onClick={handleUpdateProfileClick}
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition hover:bg-[#FDF6EE]"
                      >
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-emerald-100 text-emerald-600">
                          <UserPen className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-700">Update Profile</p>
                          <p className="text-[10px] text-slate-400">Edit your personal information</p>
                        </div>
                      </button>

                      {/* Change Password */}
                      <button
                        onClick={handleChangePasswordClick}
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition hover:bg-[#FDF6EE]"
                      >
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-amber-100 text-amber-600">
                          <KeyRound className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-700">Change Password</p>
                          <p className="text-[10px] text-slate-400">Update your account password</p>
                        </div>
                      </button>

                      {/* Logout */}
                      <button
                        onClick={handleLogoutClick}
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition hover:bg-red-50"
                      >
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-red-100 text-red-600">
                          <LogOut className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-red-600">Logout</p>
                          <p className="text-[10px] text-slate-400">Sign out of your account</p>
                        </div>
                      </button>
                    </div>
                  </div>
                </>,
                document.body
              )}
          </div>
        </div>
      </header>

      {/* Update Profile Modal */}
      <Dialog open={showUpdateProfile} onOpenChange={setShowUpdateProfile}>
        <DialogContent className="max-w-[450px] border-[#8B1E3F]/15 p-0 backdrop-blur-md">
          <DialogHeader className="flex flex-row items-center justify-between border-b border-slate-200 bg-[#FDF6EE] px-5 py-3">
            <DialogTitle className="text-base font-bold text-[#8B1E3F]">
              Update Profile
            </DialogTitle>
            <DialogDescription className="sr-only">
              Update your personal information.
            </DialogDescription>
          </DialogHeader>
          <div className="px-5 py-4">
            <form onSubmit={handleUpdateProfileSubmit} className="flex flex-col gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  First Name <span className="text-red-500">*</span>
                </span>
                <input
                  type="text"
                  value={profileData.firstName}
                  onChange={(e) => setProfileData((p) => ({ ...p, firstName: e.target.value }))}
                  className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm outline-none transition focus:border-[#8B1E3F] focus:bg-white focus:ring-2 focus:ring-[#8B1E3F]/10"
                  required
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  Last Name <span className="text-red-500">*</span>
                </span>
                <input
                  type="text"
                  value={profileData.lastName}
                  onChange={(e) => setProfileData((p) => ({ ...p, lastName: e.target.value }))}
                  className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm outline-none transition focus:border-[#8B1E3F] focus:bg-white focus:ring-2 focus:ring-[#8B1E3F]/10"
                  required
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  Mobile Number <span className="text-red-500">*</span>
                </span>
                <input
                  type="tel"
                  value={profileData.mobile}
                  onChange={(e) => setProfileData((p) => ({ ...p, mobile: e.target.value }))}
                  placeholder="Enter mobile number"
                  className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm outline-none transition focus:border-[#8B1E3F] focus:bg-white focus:ring-2 focus:ring-[#8B1E3F]/10"
                  required
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  Email
                </span>
                <input
                  type="email"
                  value={userEmail}
                  readOnly
                  className="h-9 w-full cursor-not-allowed rounded-lg border border-slate-200 bg-slate-100 px-3 text-sm text-slate-500 outline-none"
                />
                <span className="text-[10px] text-slate-400">Email cannot be modified</span>
              </label>
              <div className="mt-2 flex justify-end gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setShowUpdateProfile(false)}
                  className="flex h-9 items-center gap-1.5 rounded-lg bg-red-500 px-4 text-xs font-semibold text-white shadow-sm transition hover:bg-red-600"
                >
                  <X className="h-3.5 w-3.5" />
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-4 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700"
                >
                  <Check className="h-3.5 w-3.5" />
                  Update Profile
                </button>
              </div>
            </form>
          </div>
        </DialogContent>
      </Dialog>

      {/* Change Password Modal */}
      <Dialog open={showChangePassword} onOpenChange={setShowChangePassword}>
        <DialogContent className="max-w-[450px] border-[#8B1E3F]/15 p-0 backdrop-blur-md">
          <DialogHeader className="flex flex-row items-center justify-between border-b border-slate-200 bg-[#FDF6EE] px-5 py-3">
            <DialogTitle className="text-base font-bold text-[#8B1E3F]">
              Change Password
            </DialogTitle>
            <DialogDescription className="sr-only">
              Change your account password.
            </DialogDescription>
          </DialogHeader>
          <div className="px-5 py-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setShowChangePassword(false);
              }}
              className="flex flex-col gap-3"
            >
              <label className="flex flex-col gap-1">
                <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  Old Password <span className="text-red-500">*</span>
                </span>
                <input
                  type="password"
                  placeholder="Enter current password"
                  className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm outline-none transition focus:border-[#8B1E3F] focus:bg-white focus:ring-2 focus:ring-[#8B1E3F]/10"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  New Password <span className="text-red-500">*</span>
                </span>
                <input
                  type="password"
                  placeholder="Enter new password (min. 8 characters)"
                  className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm outline-none transition focus:border-[#8B1E3F] focus:bg-white focus:ring-2 focus:ring-[#8B1E3F]/10"
                />
              </label>
              {/* Password hint */}
              <div className="flex items-start gap-2 rounded-lg bg-slate-50 p-2.5">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-500" />
                <p className="text-[10px] leading-relaxed text-slate-500">
                  Password must contain uppercase, lowercase, number, and special character (min. 8 characters).
                </p>
              </div>
              <label className="flex flex-col gap-1">
                <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  Confirm Password <span className="text-red-500">*</span>
                </span>
                <input
                  type="password"
                  placeholder="Re-enter new password"
                  className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm outline-none transition focus:border-[#8B1E3F] focus:bg-white focus:ring-2 focus:ring-[#8B1E3F]/10"
                />
              </label>
              <div className="mt-2 flex justify-end gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setShowChangePassword(false)}
                  className="flex h-9 items-center gap-1.5 rounded-lg bg-red-500 px-4 text-xs font-semibold text-white shadow-sm transition hover:bg-red-600"
                >
                  <X className="h-3.5 w-3.5" />
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-4 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700"
                >
                  <Check className="h-3.5 w-3.5" />
                  Update Password
                </button>
              </div>
            </form>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

"use client";

import { useMemo, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronRight,
  Eye,
  Lock,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { SIDEBAR_ITEMS, type SidebarItemConfig } from "@/components/dashboard/sidebar-nav";
import {
  ALL_ROLE_NAMES,
  DEFAULT_USER_PASSWORD,
  buildDefaultUsers,
  collectSubtreeIds,
  getDefaultAccessForRole,
  saveUsers,
  type AccessLevel,
  type ManagedUser,
} from "@/lib/access-control";
import { cn } from "@/lib/utils";

interface UsersSettingsViewProps {
  users: ManagedUser[];
  canWrite: boolean;
  currentUserName: string;
}

function getSubtreeSummary(
  node: SidebarItemConfig,
  access: Record<string, AccessLevel>
): AccessLevel | "mixed" {
  const leafIds: string[] = [];
  function walk(n: SidebarItemConfig) {
    if (n.children && n.children.length > 0) n.children.forEach(walk);
    else leafIds.push(n.id);
  }
  walk(node);
  if (leafIds.length === 0) return access[node.id] ?? "none";
  const levels = new Set(leafIds.map((id) => access[id] ?? "none"));
  if (levels.size === 1) return [...levels][0];
  return "mixed";
}

function AccessToggle({
  value,
  disabled,
  onChange,
  compact = false,
}: {
  value: AccessLevel | "mixed";
  disabled?: boolean;
  onChange: (next: AccessLevel) => void;
  compact?: boolean;
}) {
  const options: { level: AccessLevel; label: string; icon: React.ComponentType<{ className?: string }>; activeCls: string }[] = [
    { level: "none", label: "No Access", icon: Lock, activeCls: "bg-slate-700 text-white shadow-sm" },
    { level: "read", label: "Read", icon: Eye, activeCls: "bg-amber-600 text-white shadow-sm" },
    { level: "write", label: "Write", icon: Pencil, activeCls: "bg-[#8B1E3F] text-white shadow-sm" },
  ];

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-lg border border-[#E5D5CF] bg-[#FAF4F1] p-0.5",
        disabled && "opacity-60"
      )}
    >
      {options.map((opt) => {
        const Icon = opt.icon;
        const active = value === opt.level;
        return (
          <button
            key={opt.level}
            type="button"
            disabled={disabled}
            onClick={() => onChange(opt.level)}
            className={cn(
              "inline-flex items-center gap-1 rounded-md font-medium transition whitespace-nowrap",
              compact ? "px-2 py-1 text-[11px]" : "px-2.5 py-1 text-[11px]",
              active
                ? opt.activeCls
                : "text-slate-600 hover:bg-white/80 hover:text-slate-900",
              disabled && "cursor-not-allowed"
            )}
          >
            <Icon className="h-3 w-3 shrink-0" />
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function UsersSettingsView({
  users,
  canWrite,
  currentUserName,
}: UsersSettingsViewProps) {
  const [draftUsers, setDraftUsers] = useState<ManagedUser[]>(users);
  const [selectedId, setSelectedId] = useState<string>(users[0]?.id ?? "");
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState(DEFAULT_USER_PASSWORD);
  const [newPreset, setNewPreset] = useState("User");
  const [addError, setAddError] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({});

  function toggleModule(id: string) {
    setExpandedModules((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  // Sync if parent users list changes externally while not dirty
  const effectiveUsers = dirty ? draftUsers : users;

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return effectiveUsers;
    return effectiveUsers.filter(
      (u) =>
        u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
    );
  }, [effectiveUsers, search]);

  const selectedUser =
    effectiveUsers.find((u) => u.id === selectedId) ??
    effectiveUsers[0] ??
    null;

  const isSelectedSuperAdmin = Boolean(
    selectedUser &&
      (selectedUser.name === "Super Admin" || selectedUser.isSystem)
  );
  const locked = !canWrite || isSelectedSuperAdmin;

  function flash(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2500);
  }

  function mutateUser(userId: string, updater: (u: ManagedUser) => ManagedUser) {
    const base = dirty ? draftUsers : users;
    const next = base.map((u) => (u.id === userId ? updater(u) : u));
    setDraftUsers(next);
    setDirty(true);
  }

  function setAccessForIds(ids: string[], level: AccessLevel) {
    if (!selectedUser || locked) return;
    mutateUser(selectedUser.id, (u) => {
      const nextAccess = { ...u.access };
      for (const id of ids) nextAccess[id] = level;
      return { ...u, access: nextAccess };
    });
  }

  function setAllAccess(level: AccessLevel) {
    if (!selectedUser || locked) return;
    const allIds = SIDEBAR_ITEMS.flatMap(collectSubtreeIds);
    setAccessForIds(allIds, level);
  }

  function handleSave() {
    if (!canWrite) return;
    saveUsers(effectiveUsers);
    setDirty(false);
    flash("User access settings saved.");
  }

  function handleDiscard() {
    setDraftUsers(users);
    setDirty(false);
    flash("Unsaved changes discarded.");
  }

  function handleResetDefaults() {
    if (!canWrite) return;
    const defaults = buildDefaultUsers();
    setDraftUsers(defaults);
    saveUsers(defaults);
    setSelectedId(defaults[0]?.id ?? "");
    setDirty(false);
    flash("All users reset to default permissions.");
  }

  function handleAddUser(e: React.FormEvent) {
    e.preventDefault();
    if (!canWrite) return;
    const name = newName.trim();
    const email = newEmail.trim().toLowerCase();
    const password = newPassword.trim();
    if (!name || !email || !password) {
      setAddError("Name, email, and password are required.");
      return;
    }
    const base = dirty ? draftUsers : users;
    if (base.some((u) => u.email.toLowerCase() === email)) {
      setAddError("A user with this email already exists.");
      return;
    }
    const id = `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString(36)}`;
    const created: ManagedUser = {
      id,
      name,
      email,
      password,
      active: true,
      access: getDefaultAccessForRole(newPreset),
    };
    const next = [...base, created];
    setDraftUsers(next);
    saveUsers(next);
    setSelectedId(created.id);
    setDirty(false);
    setNewName("");
    setNewEmail("");
    setNewPassword(DEFAULT_USER_PASSWORD);
    setAddError("");
    setShowAdd(false);
    flash(`Added user "${name}".`);
  }

  function handleDeleteUser(user: ManagedUser) {
    if (!canWrite || user.isSystem || user.name === "Super Admin") return;
    if (user.name.toLowerCase() === currentUserName.toLowerCase()) {
      flash("Cannot delete the currently logged-in user.");
      return;
    }
    const base = dirty ? draftUsers : users;
    const next = base.filter((u) => u.id !== user.id);
    setDraftUsers(next);
    saveUsers(next);
    setDirty(false);
    if (selectedId === user.id) setSelectedId(next[0]?.id ?? "");
    flash(`Deleted user "${user.name}".`);
  }

  function renderAccessRow(node: SidebarItemConfig, depth: number) {
    if (!selectedUser) return null;
    const hasChildren = Boolean(node.children && node.children.length > 0);
    const isExpanded = Boolean(expandedModules[node.id]);
    const value: AccessLevel | "mixed" = hasChildren
      ? getSubtreeSummary(node, selectedUser.access)
      : selectedUser.access[node.id] ?? "none";

    return (
      <div key={node.id}>
        <div
          className={cn(
            "flex flex-wrap items-center justify-between gap-2 border-b border-[#F1E6E2] px-4 py-2.5 transition hover:bg-[#FCF8F6]",
            depth === 0 && "bg-[#FAF4F1]/60",
            depth === 1 && "pl-9",
            depth >= 2 && "pl-14"
          )}
        >
          <div className="flex min-w-0 items-center gap-2">
            {hasChildren ? (
              <button
                type="button"
                onClick={() => toggleModule(node.id)}
                aria-expanded={isExpanded}
                className="flex min-w-0 items-center gap-1.5 text-left"
              >
                {isExpanded ? (
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#8B1E3F]" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#8B1E3F]" />
                )}
                <span
                  className={cn(
                    "truncate",
                    depth === 0
                      ? "text-[13px] font-semibold text-[#6E1631]"
                      : "text-[12.5px] font-medium text-slate-800"
                  )}
                >
                  {node.label}
                </span>
              </button>
            ) : (
              <span
                className={cn(
                  "truncate pl-5",
                  depth === 0
                    ? "text-[13px] font-semibold text-[#6E1631]"
                    : depth === 1
                      ? "text-[12.5px] font-medium text-slate-800"
                      : "text-[12px] text-slate-700"
                )}
              >
                {node.label}
              </span>
            )}
            {hasChildren && (
              <span className="rounded-full bg-[#F2E6E9] px-2 py-0.5 text-[10px] font-semibold text-[#8B1E3F]">
                {value === "mixed" ? "Mixed" : `${node.children!.length}`}
              </span>
            )}
          </div>
          <AccessToggle
            value={value}
            disabled={locked}
            compact={depth > 0}
            onChange={(lvl) => setAccessForIds(collectSubtreeIds(node), lvl)}
          />
        </div>
        {hasChildren &&
          isExpanded &&
          node.children!.map((child) => renderAccessRow(child, depth + 1))}
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 w-full flex-col gap-3">
      {/* Top Bar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-xl border border-[#EADADA] bg-white px-5 py-3 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#FDF0F2] text-[#8B1E3F]">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#6E1631]">
              Users &amp; Access Control
            </h2>
            <p className="text-xs text-slate-500">
              Configure module and menu access with Read Only or Write permissions
              per user.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {toast && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200">
              <Check className="h-3.5 w-3.5" />
              {toast}
            </span>
          )}
          {!canWrite && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
              <Eye className="h-3.5 w-3.5" />
              Read Only Access
            </span>
          )}
          {canWrite && (
            <>
              <button
                type="button"
                onClick={handleResetDefaults}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E2D3CD] bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-[#FAF4F1]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Defaults
              </button>
              <button
                type="button"
                onClick={() => setShowAdd((v) => !v)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#8B1E3F] px-3.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#6E1631]"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Add User
              </button>
            </>
          )}
        </div>
      </div>

      {/* Add User Drawer */}
      {showAdd && canWrite && (
        <form
          onSubmit={handleAddUser}
          className="shrink-0 rounded-xl border border-[#DFC4CB] bg-[#FCF7F5] p-4 shadow-sm"
        >
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#6E1631]">Create New User</h3>
            <button
              type="button"
              onClick={() => {
                setShowAdd(false);
                setAddError("");
              }}
              className="rounded-md p-1 text-slate-500 hover:bg-white hover:text-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <input
              type="text"
              placeholder="Full name / role"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="h-9 rounded-lg border border-[#DECFC9] bg-white px-3 text-xs outline-none focus:border-[#8B1E3F]"
            />
            <input
              type="email"
              placeholder="user@aiccc.live"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              className="h-9 rounded-lg border border-[#DECFC9] bg-white px-3 text-xs outline-none focus:border-[#8B1E3F]"
            />
            <input
              type="text"
              placeholder="Password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="h-9 rounded-lg border border-[#DECFC9] bg-white px-3 text-xs outline-none focus:border-[#8B1E3F]"
            />
            <select
              value={newPreset}
              onChange={(e) => setNewPreset(e.target.value)}
              className="h-9 rounded-lg border border-[#DECFC9] bg-white px-3 text-xs outline-none focus:border-[#8B1E3F]"
            >
              {ALL_ROLE_NAMES.map((r) => (
                <option key={r} value={r}>
                  Copy preset: {r}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#8B1E3F] px-4 text-xs font-semibold text-white transition hover:bg-[#6E1631]"
            >
              <Plus className="h-3.5 w-3.5" />
              Create User
            </button>
          </div>
          {addError && (
            <p className="mt-2 text-xs font-medium text-red-600">{addError}</p>
          )}
        </form>
      )}

      {/* Main Split View */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-[300px_1fr]">
        {/* Users List */}
        <div className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-[#EADADA] bg-white shadow-sm">
          <div className="shrink-0 border-b border-[#EFE3DF] p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search users..."
                className="h-8 w-full rounded-lg border border-[#E5D5CF] bg-[#FAF6F4] pl-8 pr-3 text-xs outline-none focus:border-[#8B1E3F] focus:bg-white"
              />
            </div>
          </div>
          <div className="min-h-0 flex-1 divide-y divide-[#F4EAE6] overflow-y-auto">
            {filteredUsers.map((u) => {
              const isSelected = selectedUser?.id === u.id;
              const isSys = u.isSystem || u.name === "Super Admin";
              const leafIds = SIDEBAR_ITEMS.flatMap((it) =>
                it.children ? it.children.flatMap(collectSubtreeIds) : [it.id]
              );
              const writeCount = leafIds.filter(
                (id) => (isSys ? "write" : u.access[id]) === "write"
              ).length;
              const readCount = leafIds.filter(
                (id) => (isSys ? "write" : u.access[id]) === "read"
              ).length;

              return (
                <div
                  key={u.id}
                  onClick={() => setSelectedId(u.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") setSelectedId(u.id);
                  }}
                  className={cn(
                    "flex cursor-pointer items-start justify-between gap-2 px-3.5 py-3 transition",
                    isSelected
                      ? "border-l-4 border-[#8B1E3F] bg-[#FDF1F4]"
                      : "hover:bg-[#FAF6F4]"
                  )}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-[13px] font-semibold text-slate-800">
                        {u.name}
                      </span>
                      {isSys && (
                        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#8B1E3F]" />
                      )}
                      {!u.active && (
                        <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[9px] font-semibold text-slate-600">
                          Inactive
                        </span>
                      )}
                    </div>
                    <p className="truncate text-[11px] text-slate-500">
                      {u.email}
                    </p>
                    <p className="mt-1 text-[10.5px] font-medium text-slate-500">
                      <span className="text-[#8B1E3F]">{writeCount} write</span>
                      {" · "}
                      <span className="text-amber-700">{readCount} read</span>
                    </p>
                  </div>
                  {canWrite && !isSys && (
                    <button
                      type="button"
                      title="Delete user"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteUser(u);
                      }}
                      className="rounded-md p-1 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Access Matrix */}
        <div className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-[#EADADA] bg-white shadow-sm">
          {selectedUser ? (
            <>
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[#EFE3DF] bg-[#FAF4F1] px-4 py-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-[#6E1631]">
                      {selectedUser.name}
                    </h3>
                    {isSelectedSuperAdmin && (
                      <span className="rounded-full bg-[#8B1E3F] px-2 py-0.5 text-[10px] font-semibold text-white">
                        Full System Access
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {selectedUser.email}
                    {!locked && " · Password: " + selectedUser.password}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {!locked && (
                    <>
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E2D3CD] bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">
                        <input
                          type="checkbox"
                          checked={selectedUser.active}
                          onChange={(e) =>
                            mutateUser(selectedUser.id, (u) => ({
                              ...u,
                              active: e.target.checked,
                            }))
                          }
                          className="accent-[#8B1E3F]"
                        />
                        Active
                      </label>
                      <button
                        type="button"
                        onClick={() => setAllAccess("none")}
                        className="rounded-md border border-[#E2D3CD] bg-white px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
                      >
                        All None
                      </button>
                      <button
                        type="button"
                        onClick={() => setAllAccess("read")}
                        className="rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-800 hover:bg-amber-100"
                      >
                        All Read
                      </button>
                      <button
                        type="button"
                        onClick={() => setAllAccess("write")}
                        className="rounded-md border border-[#DFC4CB] bg-[#FDF0F2] px-2 py-1 text-[11px] font-medium text-[#8B1E3F] hover:bg-[#F7DCE2]"
                      >
                        All Write
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto">
                {SIDEBAR_ITEMS.map((item) => renderAccessRow(item, 0))}
              </div>

              {canWrite && (
                <div className="flex shrink-0 items-center justify-between gap-3 border-t border-[#EFE3DF] bg-[#FCF9F7] px-4 py-2.5">
                  <span className="text-[11px] text-slate-500">
                    {dirty
                      ? "You have unsaved permission changes."
                      : "All changes saved locally."}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={!dirty}
                      onClick={handleDiscard}
                      className="rounded-lg border border-[#E2D3CD] bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Discard
                    </button>
                    <button
                      type="button"
                      disabled={!dirty}
                      onClick={handleSave}
                      className="rounded-lg bg-[#8B1E3F] px-4 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#6E1631] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Save Changes
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="grid min-h-[280px] place-items-center text-xs text-slate-500">
              Select a user to configure permissions.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

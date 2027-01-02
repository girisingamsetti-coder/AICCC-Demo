export type AccessLevel = "none" | "read" | "write";

export interface ManagedUser {
  id: string;
  name: string;
  email: string;
  password: string;
  active: boolean;
  isSystem?: boolean;
  /** Keyed by sidebar module/menu id */
  access: Record<string, AccessLevel>;
}

export interface AccessNode {
  id: string;
  label: string;
  children?: AccessNode[];
}

export const USERS_STORAGE_KEY = "aiccc_managed_users_v1";
export const USERS_EVENT = "aiccc-users-change";
export const DEFAULT_USER_PASSWORD = "Admin@2026";

export const ALL_ROLE_NAMES = [
  "Super Admin",
  "User",
  "Project Manager",
  "PMC",
  "PGMC",
  "IT",
  "Admin",
];

export const ALL_MENU_IDS = [
  "aiccc",
  "aiccc-overview",
  "call-desk",
  "works",
  "works-list",
  "bills",
  "bills-summary",
  "presentation",
  "presentation-hcm",
  "presentation-mbook",
  "presentation-mbook-new",
  "physical-progress",
  "physical-progress-overview",
  "lands",
  "lands-parcels",
  "grievances",
  "grievances-dashboard",
  "grievances-tickets",
  "grievances-tasks",
  "ens",
  "ens-rfi",
  "ens-dashboard",
  "ens-environment",
  "ens-ohs",
  "ens-road-safety",
  "ens-social",
  "ens-social-gender",
  "ens-social-labour-law",
  "ens-social-skill",
  "ens-social-safeguard",
  "ground-observations",
  "ground-obs-feed",
  "reports",
  "reports-cctv",
  "aiccc-reports",
  "aiccc-reports-summary",
  "settings",
  "settings-users",
  "settings-theme",
] as const;

export function roleNameToEmail(name: string): string {
  return name.toLowerCase().replace(/\s+/g, "") + "@aiccc.live";
}

function buildUniformAccess(level: AccessLevel): Record<string, AccessLevel> {
  const out: Record<string, AccessLevel> = {};
  for (const id of ALL_MENU_IDS) out[id] = level;
  return out;
}

export function getDefaultAccessForRole(roleName: string): Record<string, AccessLevel> {
  if (roleName === "Super Admin" || roleName === "Admin") {
    return buildUniformAccess("write");
  }
  if (roleName === "IT") {
    const out = buildUniformAccess("read");
    out.settings = "write";
    out["settings-users"] = "write";
    out["settings-theme"] = "write";
    return out;
  }
  if (roleName === "Project Manager") {
    const out = buildUniformAccess("write");
    out.settings = "none";
    out["settings-users"] = "none";
    out["settings-theme"] = "none";
    return out;
  }
  // User, PMC, PGMC -> Read Only across non-settings modules by default
  const out = buildUniformAccess("read");
  out.settings = "none";
  out["settings-users"] = "none";
  out["settings-theme"] = "none";
  return out;
}

export function buildDefaultUsers(): ManagedUser[] {
  return ALL_ROLE_NAMES.map((name) => ({
    id: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    name,
    email: roleNameToEmail(name),
    password: DEFAULT_USER_PASSWORD,
    active: true,
    isSystem: name === "Super Admin",
    access: getDefaultAccessForRole(name),
  }));
}

export function loadUsers(): ManagedUser[] {
  if (typeof window === "undefined") return buildDefaultUsers();
  try {
    const raw = window.localStorage.getItem(USERS_STORAGE_KEY);
    if (!raw) return buildDefaultUsers();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return buildDefaultUsers();
    // Ensure Super Admin always keeps write access to settings-users
    return parsed.map((u: ManagedUser) => {
      const access = { ...buildUniformAccess("none"), ...(u.access || {}) };
      if (u.name === "Super Admin" || u.isSystem) {
        access.settings = "write";
        access["settings-users"] = "write";
        access["settings-theme"] = "write";
      }
      return { ...u, active: u.active !== false, access };
    });
  } catch {
    return buildDefaultUsers();
  }
}

export function saveUsers(users: ManagedUser[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
    window.dispatchEvent(new Event(USERS_EVENT));
  } catch {
    // Ignore storage errors
  }
}

export function findUserByName(name: string | null, users?: ManagedUser[]): ManagedUser | null {
  if (!name) return null;
  const list = users ?? loadUsers();
  const norm = name.trim().toLowerCase();
  return list.find((u) => u.name.trim().toLowerCase() === norm || u.email.trim().toLowerCase() === norm) ?? null;
}

export function getAccessLevel(user: ManagedUser | null, itemId: string): AccessLevel {
  if (!user) return "none";
  if (user.name === "Super Admin" || user.isSystem) return "write";
  return user.access?.[itemId] ?? "none";
}

export function canViewLeaf(user: ManagedUser | null, itemId: string): boolean {
  return getAccessLevel(user, itemId) !== "none";
}

export function canWriteItem(user: ManagedUser | null, itemId: string): boolean {
  return getAccessLevel(user, itemId) === "write";
}

export function filterNavItems<T extends AccessNode>(items: T[], user: ManagedUser | null): T[] {
  if (!user) return [];
  const result: T[] = [];
  for (const item of items) {
    if (item.children && item.children.length > 0) {
      const visibleChildren = filterNavItems(item.children as T[], user);
      if (visibleChildren.length > 0) {
        result.push({ ...item, children: visibleChildren });
      }
    } else if (canViewLeaf(user, item.id)) {
      result.push(item);
    }
  }
  return result;
}

export function getFirstAccessibleId<T extends AccessNode>(items: T[]): string | null {
  for (const item of items) {
    if (item.children && item.children.length > 0) {
      const nested = getFirstAccessibleId(item.children);
      if (nested) return nested;
    } else {
      return item.id;
    }
  }
  return null;
}

export function hasAccessToItem<T extends AccessNode>(items: T[], targetId: string): boolean {
  for (const item of items) {
    if (item.id === targetId && (!item.children || item.children.length === 0)) return true;
    if (item.children && hasAccessToItem(item.children, targetId)) return true;
  }
  return false;
}

export function collectSubtreeIds(node: AccessNode): string[] {
  const ids = [node.id];
  if (node.children) {
    for (const c of node.children) ids.push(...collectSubtreeIds(c));
  }
  return ids;
}

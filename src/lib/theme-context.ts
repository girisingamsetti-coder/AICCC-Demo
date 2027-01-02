export type AppTheme = "apcrda" | "glass";

export const THEME_STORAGE_KEY = "aiccc_theme_v1";
export const THEME_EVENT = "aiccc-theme-change";

export function loadTheme(): AppTheme {
  if (typeof window === "undefined") return "apcrda";
  try {
    const val = window.localStorage.getItem(THEME_STORAGE_KEY);
    return val === "glass" ? "glass" : "apcrda";
  } catch {
    return "apcrda";
  }
}

export function applyTheme(theme: AppTheme): void {
  if (typeof document === "undefined") return;
  document.documentElement.setAttribute("data-theme", theme);
}

export function saveTheme(theme: AppTheme): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage errors
  }
  applyTheme(theme);
  window.dispatchEvent(new Event(THEME_EVENT));
}

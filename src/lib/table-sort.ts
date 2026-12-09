export type SortDir = "asc" | "desc";

export interface SortState<K extends string = string> {
  key: K | null;
  dir: SortDir;
}

/**
 * Toggle a column sort state across 3 steps:
 *   unsorted (`key: null`) -> `defaultDir` -> opposite direction -> unsorted (`key: null`).
 */
export function toggleSortState<K extends string>(
  prev: SortState<K>,
  key: K,
  defaultDir: SortDir = "asc"
): SortState<K> {
  if (prev.key !== key) {
    return { key, dir: defaultDir };
  }
  if (prev.dir === defaultDir) {
    return { key, dir: defaultDir === "asc" ? "desc" : "asc" };
  }
  return { key: null, dir: defaultDir };
}

/** Natural/numeric comparator that keeps null, undefined, and empty strings at the bottom. */
export function compareSortValues(
  a: string | number | null | undefined,
  b: string | number | null | undefined,
  dir: SortDir
): number {
  const aEmpty = a === null || a === undefined || a === "";
  const bEmpty = b === null || b === undefined || b === "";
  if (aEmpty && bEmpty) return 0;
  if (aEmpty) return 1;
  if (bEmpty) return -1;

  let cmp = 0;
  if (typeof a === "number" && typeof b === "number") {
    cmp = a - b;
  } else {
    cmp = String(a).localeCompare(String(b), undefined, {
      numeric: true,
      sensitivity: "base",
    });
  }
  return dir === "asc" ? cmp : -cmp;
}

/** Return a sorted copy of `rows` using `sort` and per-column `accessors`. */
export function sortRows<T, K extends string>(
  rows: readonly T[],
  sort: SortState<K>,
  accessors: Record<K, (row: T) => string | number | null | undefined>
): T[] {
  if (!sort.key) return [...rows];
  const getter = accessors[sort.key];
  if (!getter) return [...rows];
  return [...rows].sort((a, b) =>
    compareSortValues(getter(a), getter(b), sort.dir)
  );
}

/** Convert "November - 2026" month labels into a sortable timestamp (or null if unparseable). */
export function monthLabelToTimestamp(label: string | undefined): number | null {
  if (!label) return null;
  const parsed = Date.parse(`1 ${label.replace(" - ", " ")}`);
  return Number.isNaN(parsed) ? null : parsed;
}

"use client";

import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import type { SortDir } from "@/lib/table-sort";
import { cn } from "@/lib/utils";

export function SortIcon({
  active,
  dir,
  className,
}: {
  active: boolean;
  dir: SortDir;
  className?: string;
}) {
  if (!active) {
    return (
      <ArrowUpDown
        className={cn("inline-block h-3 w-3 shrink-0 opacity-45", className)}
      />
    );
  }
  return dir === "asc" ? (
    <ArrowUp className={cn("inline-block h-3 w-3 shrink-0", className)} />
  ) : (
    <ArrowDown className={cn("inline-block h-3 w-3 shrink-0", className)} />
  );
}

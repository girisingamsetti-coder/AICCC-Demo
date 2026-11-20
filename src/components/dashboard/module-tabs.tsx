"use client";

import { LayoutDashboard, Table2, ClipboardList } from "lucide-react";
import { cn } from "@/lib/utils";

export type MenuKey = "dashboard" | "summary" | "entrylog";

export interface MenuItem {
  key: MenuKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const MENU_ITEMS: MenuItem[] = [
  {
    key: "dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
  },
  {
    key: "summary",
    label: "Summary",
    icon: Table2,
  },
  {
    key: "entrylog",
    label: "Daily Entry Log",
    icon: ClipboardList,
  },
];

interface TabBarProps {
  active: MenuKey;
  onSelect: (key: MenuKey) => void;
}

export function ModuleTabs({ active, onSelect }: TabBarProps) {
  return (
    <nav className="border-b border-slate-200 bg-white">
      <div className="flex items-stretch gap-2 border-y border-slate-200 bg-white p-2">
        {MENU_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.key;
          return (
            <button
              key={item.key}
              onClick={() => onSelect(item.key)}
              className={cn(
                "flex flex-1 items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm font-bold transition-all duration-200",
                isActive
                  ? "border-[#8B1E3F] bg-[#8B1E3F] text-white shadow-sm"
                  : "border-slate-200 bg-white text-slate-600 hover:border-[#8B1E3F]/30 hover:bg-slate-50"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

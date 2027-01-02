"use client";

import { useState } from "react";
import {
  Gauge,
  Headset,
  LayoutGrid,
  ReceiptText,
  SlidersHorizontal,
  MapPin,
  MessageSquareText,
  ShieldCheck,
  Video,
  FileText,
  Contact,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Ticket,
  List,
  Trees,
  TrafficCone,
  OctagonAlert,
  Users,
  VenusAndMars,
  Briefcase,
  Wrench,
  ShieldAlert,
  Presentation,
  Settings,
  Palette,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface SidebarItemConfig {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  children?: SidebarItemConfig[];
}

export const SIDEBAR_ITEMS: SidebarItemConfig[] = [
  {
    id: "aiccc",
    label: "AICCC",
    icon: Gauge,
    children: [{ id: "aiccc-overview", label: "Overview", icon: Gauge }],
  },
  {
    id: "call-desk",
    label: "Call Desk",
    icon: Headset,
  },
  {
    id: "works",
    label: "Works",
    icon: LayoutGrid,
    children: [{ id: "works-list", label: "All Works", icon: LayoutGrid }],
  },
  {
    id: "bills",
    label: "Bills",
    icon: ReceiptText,
    children: [{ id: "bills-summary", label: "Bill Summary", icon: ReceiptText }],
  },
  {
    id: "presentation",
    label: "Presentation",
    icon: Presentation,
    children: [
      { id: "presentation-hcm", label: "HCM", icon: FileText },
      { id: "presentation-mbook", label: "M-book", icon: ReceiptText },
      { id: "presentation-mbook-new", label: "MBook", icon: ReceiptText },
    ],
  },
  {
    id: "physical-progress",
    label: "Physical Progress",
    icon: SlidersHorizontal,
    children: [
      {
        id: "physical-progress-overview",
        label: "Progress Overview",
        icon: SlidersHorizontal,
      },
    ],
  },
  {
    id: "lands",
    label: "Lands",
    icon: MapPin,
    children: [{ id: "lands-parcels", label: "Land Parcels", icon: MapPin }],
  },
  {
    id: "grievances",
    label: "Grievances",
    icon: MessageSquareText,
    children: [
      { id: "grievances-dashboard", label: "Dashboard", icon: Gauge },
      { id: "grievances-tickets", label: "Tickets", icon: Ticket },
      { id: "grievances-tasks", label: "Tasks", icon: List },
    ],
  },
  {
    id: "ens",
    label: "E&S",
    icon: ShieldCheck,
    children: [
      { id: "ens-rfi", label: "RFI Checklist", icon: ClipboardCheck },
      { id: "ens-dashboard", label: "E&S Dashboard", icon: Gauge },
      { id: "ens-environment", label: "Environment", icon: Trees },
      { id: "ens-ohs", label: "OHS", icon: TrafficCone },
      { id: "ens-road-safety", label: "Road Safety", icon: OctagonAlert },
      {
        id: "ens-social",
        label: "Social",
        icon: Users,
        children: [
          { id: "ens-social-gender", label: "Gender", icon: VenusAndMars },
          { id: "ens-social-labour-law", label: "Labour Law", icon: Briefcase },
          {
            id: "ens-social-skill",
            label: "Skill & Employment",
            icon: Wrench,
          },
          {
            id: "ens-social-safeguard",
            label: "Safeguard (MRP)",
            icon: ShieldAlert,
          },
        ],
      },
    ],
  },
  {
    id: "ground-observations",
    label: "Ground Observations",
    icon: Video,
    children: [{ id: "ground-obs-feed", label: "CCTV", icon: Video }],
  },
  {
    id: "reports",
    label: "Reports",
    icon: FileText,
    children: [
      { id: "reports-cctv", label: "CCTV Report", icon: Video },
    ],
  },
  {
    id: "aiccc-reports",
    label: "AICCC Reports",
    icon: Contact,
    children: [
      { id: "aiccc-reports-summary", label: "Summary Reports", icon: Contact },
    ],
  },
  {
    id: "settings",
    label: "Settings",
    icon: Settings,
    children: [
      { id: "settings-users", label: "Users", icon: Users },
      { id: "settings-theme", label: "Theme", icon: Palette },
    ],
  },
];

function containsActiveItem(
  node: SidebarItemConfig,
  activeItemId: string
): boolean {
  if (node.id === activeItemId) return true;
  return Boolean(
    node.children?.some((child) => containsActiveItem(child, activeItemId))
  );
}

function getDefaultSelectionId(item: SidebarItemConfig): string {
  if (item.id === "ens") return "ens-dashboard";
  if (item.children && item.children.length > 0) {
    return getDefaultSelectionId(item.children[0]);
  }
  return item.id;
}

interface SidebarNavProps {
  open: boolean;
  onExpand?: () => void;
  onCloseMobile: () => void;
  activeItemId: string;
  onSelectItem: (itemId: string, parentId?: string) => void;
  items?: SidebarItemConfig[];
}

export function SidebarNav({
  open,
  onExpand,
  onCloseMobile,
  activeItemId,
  onSelectItem,
  items = SIDEBAR_ITEMS,
}: SidebarNavProps) {
  const [hoverExpanded, setHoverExpanded] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    grievances: false,
    ens: false,
    "ens-social": false,
    presentation: false,
    settings: false,
  });

  function handleGroupClick(item: SidebarItemConfig) {
    const currentlyExpanded = Boolean(expandedGroups[item.id]);
    const isGroupActive = containsActiveItem(item, activeItemId);

    if (!isGroupActive) {
      setExpandedGroups((prev) => ({ ...prev, [item.id]: true }));
      onSelectItem(getDefaultSelectionId(item), item.id);
    } else {
      setExpandedGroups((prev) => ({
        ...prev,
        [item.id]: !currentlyExpanded,
      }));
    }
  }

  function renderNode(
    item: SidebarItemConfig,
    depth: number,
    parentId?: string
  ) {
    const Icon = item.icon;
    const hasChildren = Boolean(item.children && item.children.length > 0);
    const isExpanded = Boolean(expandedGroups[item.id]);
    const isGroupActive = containsActiveItem(item, activeItemId);
    const isLeafActive = activeItemId === item.id;

    if (!hasChildren) {
      return (
        <li key={item.id}>
          <button
            type="button"
            onClick={() => {
              onSelectItem(item.id, parentId);
              setHoverExpanded(false);
              onCloseMobile();
            }}
            className={cn(
              "flex w-full items-center gap-2.5 rounded-lg px-3 text-left transition",
              depth === 0 ? "py-2.5 text-[13px]" : "py-2 text-[12.5px]",
              isLeafActive
                ? "border-l-4 border-[#C89B3C] bg-[#8B1E3F] font-bold text-white shadow-sm"
                : "font-bold text-[#2A2226] hover:bg-[#F2E8E9]"
            )}
          >
            <Icon
              strokeWidth={2.5}
              className={cn(
                "h-4 w-4 shrink-0",
                isLeafActive ? "text-white" : "text-[#8B1E3F]"
              )}
            />
            <span className="flex-1 truncate">{item.label}</span>
          </button>
        </li>
      );
    }

    return (
      <li key={item.id}>
        <button
          type="button"
          onClick={() => handleGroupClick(item)}
          aria-expanded={isExpanded}
          className={cn(
            "flex w-full items-center gap-2.5 rounded-xl px-3 text-left transition",
            depth === 0 ? "py-2.5 text-[13px]" : "py-2 text-[12.5px]",
            isExpanded || isGroupActive
              ? depth === 0
                ? "bg-[#F3EAEB] font-bold text-[#1F1A1C]"
                : "font-bold text-[#8B1E3F] hover:bg-[#F2E8E9]/70"
              : "font-bold text-[#2A2226] hover:bg-[#F2E8E9]/70"
          )}
        >
          <Icon strokeWidth={2.5} className="h-4 w-4 shrink-0 text-[#8B1E3F]" />
          <span className="flex-1 truncate">{item.label}</span>
          {isExpanded ? (
            <ChevronUp strokeWidth={2.5} className="h-3.5 w-3.5 shrink-0 text-slate-600" />
          ) : (
            <ChevronDown strokeWidth={2.5} className="h-3.5 w-3.5 shrink-0 text-slate-500" />
          )}
        </button>

        {isExpanded && item.children && (
          <ul className="ml-4 mt-1.5 space-y-1 border-l border-[#DFC9CC] pl-2.5">
            {item.children.map((child) =>
              renderNode(child, depth + 1, item.id)
            )}
          </ul>
        )}
      </li>
    );
  }

  const navContent = (
    <aside className="flex h-full w-[250px] shrink-0 flex-col border-r border-[#EADADA] bg-[#FAF6F4] select-none">
      {/* Scrollable Navigation Tree */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3">
        <ul className="space-y-1">
          {items.map((item) => renderNode(item, 0))}
        </ul>
      </nav>
    </aside>
  );

  const collapsedRail = (
    <aside className="flex h-full w-[62px] shrink-0 flex-col border-r border-[#EADADA] bg-[#FAF6F4] select-none">
      {/* Always-visible Icon Rail */}
      <nav className="flex-1 overflow-y-auto px-1.5 py-2.5">
        <ul className="flex flex-col items-center gap-1.5">
          {items.map((item) => {
            const Icon = item.icon;
            const isGroupActive = containsActiveItem(item, activeItemId);
            const hasChildren = Boolean(
              item.children && item.children.length > 0
            );

            return (
              <li key={item.id} className="w-full">
                <button
                  type="button"
                  title={item.label}
                  aria-label={item.label}
                  onMouseEnter={() => {
                    setHoverExpanded(true);
                  }}
                  onClick={() => {
                    if (hasChildren) {
                      setExpandedGroups((prev) => ({
                        ...prev,
                        [item.id]: true,
                      }));
                      onSelectItem(getDefaultSelectionId(item), item.id);
                      onExpand?.();
                    } else {
                      onSelectItem(item.id);
                    }
                  }}
                  className={cn(
                    "mx-auto flex h-10 w-10 items-center justify-center rounded-xl transition",
                    isGroupActive
                      ? "border-l-4 border-[#C89B3C] bg-[#8B1E3F] text-white shadow-sm"
                      : "text-[#8B1E3F] hover:bg-[#F2E8E9]"
                  )}
                >
                  <Icon strokeWidth={2.5} className="h-4 w-4 shrink-0" />
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );

  return (
    <>
      {/* Desktop: 250px when pinned open; 62px icon rail when collapsed, expanding on hover */}
      <div
        onMouseEnter={() => {
          if (!open) setHoverExpanded(true);
        }}
        onMouseLeave={() => {
          if (!open) setHoverExpanded(false);
        }}
        className={cn(
          "relative hidden h-full shrink-0 transition-all duration-200 lg:block",
          open ? "w-[250px]" : "w-[62px]"
        )}
      >
        {open ? (
          navContent
        ) : (
          <>
            {collapsedRail}
            {hoverExpanded && (
              <div className="absolute inset-y-0 left-0 z-50 h-full shadow-2xl">
                {navContent}
              </div>
            )}
          </>
        )}
      </div>

      {/* Mobile/Tablet: icon rail always visible when collapsed (expands on hover), overlay drawer when open */}
      {!open && (
        <div
          onMouseEnter={() => setHoverExpanded(true)}
          onMouseLeave={() => setHoverExpanded(false)}
          className="relative h-full w-[62px] shrink-0 lg:hidden"
        >
          {collapsedRail}
          {hoverExpanded && (
            <div className="absolute inset-y-0 left-0 z-50 h-full shadow-2xl">
              {navContent}
            </div>
          )}
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/30 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full shadow-2xl">{navContent}</div>
        </div>
      )}
    </>
  );
}

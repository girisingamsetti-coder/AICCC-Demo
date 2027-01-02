"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Filter,
  LayoutGrid,
  Maximize2,
  Search,
  Video,
  VideoOff,
  X,
  XCircle,
} from "lucide-react";
import {
  CCTV_CAMERAS,
  CCTV_PROJECTS,
  type CctvCamera,
} from "@/lib/cctv-data";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

type FilterMode =
  | "all"
  | "available"
  | "unavailable"
  | "active"
  | "inactive";

export function CctvObservationsView() {
  const [filterMode, setFilterMode] = useState<FilterMode>("all");
  const [department, setDepartment] = useState("all");
  const [fundSource, setFundSource] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedCamera, setSelectedCamera] = useState<CctvCamera | null>(null);

  const departments = useMemo(
    () => Array.from(new Set(CCTV_PROJECTS.map((p) => p.department))).sort(),
    []
  );
  const fundSources = useMemo(
    () => Array.from(new Set(CCTV_PROJECTS.map((p) => p.fundSource))).sort(),
    []
  );

  // Scoped projects & cameras based on Department / Fund Source / Search
  const matchingProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return CCTV_PROJECTS.filter((p) => {
      if (department !== "all" && p.department !== department) return false;
      if (fundSource !== "all" && p.fundSource !== fundSource) return false;
      if (q && !p.project.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [department, fundSource, search]);

  const matchingCameras = useMemo(() => {
    const q = search.trim().toLowerCase();
    return CCTV_CAMERAS.filter((c) => {
      if (department !== "all" && c.department !== department) return false;
      if (fundSource !== "all" && c.fundSource !== fundSource) return false;
      if (
        q &&
        !c.project.toLowerCase().includes(q) &&
        !c.name.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [department, fundSource, search]);

  const counts = useMemo(() => {
    const totalProjects = matchingProjects.length;
    const availableProjects = matchingProjects.filter((p) => p.available).length;
    const unavailableProjects = totalProjects - availableProjects;
    const activeCameras = matchingCameras.filter(
      (c) => c.status === "Active"
    ).length;
    const inactiveCameras = matchingCameras.length - activeCameras;
    return {
      totalProjects,
      availableProjects,
      unavailableProjects,
      activeCameras,
      inactiveCameras,
    };
  }, [matchingProjects, matchingCameras]);

  const displayedCameras = useMemo(() => {
    if (filterMode === "active") {
      return matchingCameras.filter((c) => c.status === "Active");
    }
    if (filterMode === "inactive") {
      return matchingCameras.filter((c) => c.status === "Inactive");
    }
    return matchingCameras;
  }, [matchingCameras, filterMode]);

  const unavailableProjectsList = useMemo(
    () => matchingProjects.filter((p) => !p.available),
    [matchingProjects]
  );

  function toggleMode(mode: FilterMode) {
    setFilterMode((prev) => (prev === mode ? "all" : mode));
  }

  const selectedIndex = selectedCamera
    ? displayedCameras.findIndex((c) => c.id === selectedCamera.id)
    : -1;

  return (
    <div className="flex flex-col gap-3 pb-4">
      {/* Top Toolbar: Heading + 5 Stat Filter Pills + Dropdowns + Search */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-sm">
        <div className="flex flex-wrap items-center gap-1.5">
          <h2 className="mr-1.5 whitespace-nowrap text-[14px] font-bold text-[#8B1E3F]">
            Project Observations
          </h2>

          <StatPill
            icon={<LayoutGrid className="h-3 w-3 text-[#8B1E3F]" />}
            label="Total Projects"
            count={counts.totalProjects}
            active={filterMode === "all"}
            tone="maroon"
            onClick={() => setFilterMode("all")}
          />
          <StatPill
            icon={<CheckCircle2 className="h-3 w-3 text-emerald-600" />}
            label="Available Projects"
            count={counts.availableProjects}
            active={filterMode === "available"}
            tone="green"
            onClick={() => toggleMode("available")}
          />
          <StatPill
            icon={<XCircle className="h-3 w-3 text-red-600" />}
            label="Unavailable Projects"
            count={counts.unavailableProjects}
            active={filterMode === "unavailable"}
            tone="red"
            onClick={() => toggleMode("unavailable")}
          />
          <StatPill
            icon={<Video className="h-3 w-3 text-emerald-600" />}
            label="Active Cameras"
            count={counts.activeCameras}
            active={filterMode === "active"}
            tone="green"
            onClick={() => toggleMode("active")}
          />
          <StatPill
            icon={<VideoOff className="h-3 w-3 text-red-600" />}
            label="Inactive Cameras"
            count={counts.inactiveCameras}
            active={filterMode === "inactive"}
            tone="red"
            onClick={() => toggleMode("inactive")}
          />
        </div>

        {/* Right filters */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <select
              aria-label="Filter by Department"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="h-8 appearance-none rounded-md border border-slate-200 bg-white pl-2.5 pr-7 text-xs font-medium text-slate-700 outline-none transition focus:border-[#8B1E3F] focus:ring-2 focus:ring-[#8B1E3F]/10"
            >
              <option value="all">All Departments</option>
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          </div>

          <div className="relative">
            <Filter className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
            <select
              aria-label="Filter by Fund Source"
              value={fundSource}
              onChange={(e) => setFundSource(e.target.value)}
              className="h-8 appearance-none rounded-md border border-slate-200 bg-white pl-7 pr-7 text-xs font-medium text-slate-700 outline-none transition focus:border-[#8B1E3F] focus:ring-2 focus:ring-[#8B1E3F]/10"
            >
              <option value="all">All Fund Sources</option>
              {fundSources.map((fs) => (
                <option key={fs} value={fs}>
                  {fs}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search or select project..."
              aria-label="Search or select project"
              className="h-8 w-52 rounded-md border border-slate-200 bg-white pl-8 pr-7 text-xs text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#8B1E3F] focus:ring-2 focus:ring-[#8B1E3F]/10"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main 4-Column Grid */}
      {filterMode === "unavailable" ? (
        unavailableProjectsList.length === 0 ? (
          <EmptyState onReset={() => { setFilterMode("all"); setDepartment("all"); setFundSource("all"); setSearch(""); }} />
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {unavailableProjectsList.map((proj) => (
              <div
                key={proj.sno}
                className="flex flex-col overflow-hidden rounded-md border border-[#E2CECA] bg-white shadow-sm"
              >
                <div className="flex aspect-[16/10] flex-col items-center justify-center gap-2 bg-slate-100 px-4 text-center">
                  <div className="grid h-10 w-10 place-items-center rounded-full bg-red-50 text-red-500">
                    <VideoOff className="h-5 w-5" />
                  </div>
                  <p className="text-xs font-medium text-slate-500">
                    Camera feed not available
                  </p>
                  <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                    <span>{proj.department}</span>
                    <span>&middot;</span>
                    <span>{proj.fundSource}</span>
                  </div>
                </div>
                <div className="bg-[#5B141A] px-3 py-1.5 text-white">
                  <p
                    title={proj.project}
                    className="truncate text-[11.5px] font-medium leading-snug"
                  >
                    {proj.project}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )
      ) : displayedCameras.length === 0 ? (
        <EmptyState onReset={() => { setFilterMode("all"); setDepartment("all"); setFundSource("all"); setSearch(""); }} />
      ) : (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {displayedCameras.map((cam) => (
            <div
              key={cam.id}
              onClick={() => setSelectedCamera(cam)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setSelectedCamera(cam);
                }
              }}
              className="group cursor-pointer overflow-hidden rounded-md border border-[#D8C5C0] bg-white text-left shadow-sm transition hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[#8B1E3F]/40"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-900">
                <img
                  src={cam.imageUrl}
                  alt={`${cam.project} - ${cam.name}`}
                  loading="lazy"
                  style={cam.viewStyle}
                  className="h-full w-full object-cover transition duration-300 group-hover:brightness-105"
                />
                {filterMode === "inactive" && (
                  <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-red-600/90 px-2 py-0.5 text-[10px] font-semibold text-white shadow">
                    <VideoOff className="h-2.5 w-2.5" />
                    Inactive
                  </span>
                )}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedCamera(cam);
                  }}
                  aria-label={`Expand ${cam.name}`}
                  className="absolute bottom-2 right-2 grid h-7 w-7 place-items-center rounded-full bg-black/70 text-white shadow transition hover:bg-[#5B141A]"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="bg-[#5B141A] px-3 py-1.5 text-white">
                <p
                  title={`${cam.project} (${cam.name})`}
                  className="truncate text-[11.5px] font-medium leading-snug"
                >
                  {cam.project}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Fullscreen Camera Lightbox Dialog */}
      <Dialog
        open={Boolean(selectedCamera)}
        onOpenChange={(open) => {
          if (!open) setSelectedCamera(null);
        }}
      >
        <DialogContent className="max-w-4xl overflow-hidden border-[#D8C5C0] p-0">
          {selectedCamera && (
            <>
              <DialogHeader className="bg-[#5B141A] px-4 py-3 text-left text-white">
                <DialogTitle className="pr-8 text-sm font-semibold text-white">
                  {selectedCamera.project}
                </DialogTitle>
                <DialogDescription className="text-xs text-white/80">
                  {selectedCamera.name} &middot; {selectedCamera.type} Camera
                  &middot; {selectedCamera.department} &middot;{" "}
                  {selectedCamera.fundSource}
                </DialogDescription>
              </DialogHeader>

              <div className="relative overflow-hidden bg-slate-950">
                <img
                  src={selectedCamera.imageUrl}
                  alt={selectedCamera.project}
                  style={selectedCamera.viewStyle}
                  className="max-h-[65vh] w-full object-contain"
                />
                <div className="absolute left-3 top-3 flex items-center gap-2">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold shadow",
                      selectedCamera.status === "Active"
                        ? "bg-emerald-600 text-white"
                        : "bg-red-600 text-white"
                    )}
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-white" />
                    {selectedCamera.status}
                  </span>
                  <span className="rounded-full bg-black/65 px-2.5 py-0.5 text-[11px] text-white">
                    {selectedCamera.lastUpdated}
                  </span>
                </div>

                {selectedIndex > 0 && (
                  <button
                    type="button"
                    aria-label="Previous camera"
                    onClick={() =>
                      setSelectedCamera(displayedCameras[selectedIndex - 1])
                    }
                    className="absolute left-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-black/60 text-white transition hover:bg-black/80"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                )}
                {selectedIndex >= 0 &&
                  selectedIndex < displayedCameras.length - 1 && (
                    <button
                      type="button"
                      aria-label="Next camera"
                      onClick={() =>
                        setSelectedCamera(displayedCameras[selectedIndex + 1])
                      }
                      className="absolute right-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-black/60 text-white transition hover:bg-black/80"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 bg-white px-4 py-2.5 text-xs text-slate-600">
                <div className="flex flex-wrap items-center gap-3">
                  <span>
                    Camera:{" "}
                    <strong className="text-slate-900">
                      {selectedCamera.name}
                    </strong>
                  </span>
                  <span>
                    Uptime:{" "}
                    <strong className="text-slate-900">
                      {selectedCamera.uptimePct}%
                    </strong>
                  </span>
                </div>
                <span className="text-[11px] text-slate-400">
                  {selectedIndex + 1} of {displayedCameras.length}
                </span>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function StatPill({
  icon,
  label,
  count,
  active,
  tone,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  count: number;
  active: boolean;
  tone: "maroon" | "green" | "red";
  onClick: () => void;
}) {
  const toneClasses = {
    maroon: "border-[#E3C7CA] bg-[#FDF7F7] text-[#4E2328] hover:bg-[#F9ECEE]",
    green:
      "border-emerald-300 bg-emerald-50/70 text-emerald-900 hover:bg-emerald-50",
    red: "border-red-300 bg-red-50/70 text-red-900 hover:bg-red-50",
  }[tone];

  const countClasses = {
    maroon: "bg-[#F5E3E5] text-[#8B1E3F]",
    green: "bg-emerald-100 text-emerald-700",
    red: "bg-red-100 text-red-700",
  }[tone];

  const ringClasses = {
    maroon: "ring-[#8B1E3F]/30",
    green: "ring-emerald-500/35",
    red: "ring-red-500/35",
  }[tone];

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition",
        toneClasses,
        active && `ring-2 ${ringClasses}`
      )}
    >
      {icon}
      <span className="whitespace-nowrap">{label}</span>
      <span
        className={cn(
          "rounded-full px-1.5 py-0.2 text-[10.5px] font-bold leading-tight",
          countClasses
        )}
      >
        {count}
      </span>
    </button>
  );
}

function EmptyState({ onReset }: { onReset: () => void }) {
  return (
    <div className="grid min-h-[260px] place-items-center rounded-lg border border-slate-200 bg-white p-8 text-center">
      <div>
        <p className="text-sm font-semibold text-slate-700">
          No matching CCTV observations found
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Try clearing the active filters or search query.
        </p>
        <button
          type="button"
          onClick={onReset}
          className="mt-4 rounded-md bg-[#5B141A] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#7A1A37]"
        >
          Reset Filters
        </button>
      </div>
    </div>
  );
}

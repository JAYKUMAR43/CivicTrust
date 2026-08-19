import React, { useState, useEffect, useCallback } from "react";
import { citizenAPI } from "../../api/client";
import { ProjectCard } from "./ProjectCard";
import { ProjectMap } from "./ProjectMap";

export const ProjectDirectory = ({
  onSelectProject,
  onOpenReport,
  onOpenTrack,
  selectedDistrictId = "",
  onDistrictChange,
}) => {
  const [projects, setProjects] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState("card"); // "card" | "map"
  const [errorMsg, setErrorMsg] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // "all" | "ongoing" | "completed" | "planned"

  // 1. Fetch available districts for filtering
  useEffect(() => {
    citizenAPI
      .getDistricts()
      .then((res) => {
        if (Array.isArray(res.data)) {
          setDistricts(res.data);
        }
      })
      .catch((err) => {
        console.error("Error fetching districts in ProjectDirectory:", err);
      });
  }, []);

  // 2. Fetch projects with useCallback to fix ESLint warning and stale closures
  const fetchProjects = useCallback(() => {
    setLoading(true);
    setErrorMsg("");
    const params = {};
    if (selectedDistrictId) params.district_id = selectedDistrictId;

    citizenAPI
      .getProjects(params)
      .then((res) => {
        setProjects(res.data || []);
        setErrorMsg("");
      })
      .catch((err) => {
        console.error("Error loading projects:", err);
        setErrorMsg("Failed to load infrastructure projects. Please check backend connection.");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [selectedDistrictId]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  // Filter projects by status if selected
  const displayedProjects = projects.filter((p) => {
    if (statusFilter === "all") return true;
    return (p.status || "").toLowerCase() === statusFilter.toLowerCase();
  });

  const selectedDistrictName = districts.find(
    (d) => d.id === parseInt(selectedDistrictId)
  )?.name;

  return (
    <div className="w-full space-y-6">
      {/* Top Action & View Toggle Header Area */}
      <div className="flex flex-col md:flex-row md:justify-between md:items-end gap-md">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-50 text-teal-800 border border-teal-200 uppercase tracking-wider">
              Public Infrastructure Ledger
            </span>
            {selectedDistrictName && (
              <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                Jurisdiction: {selectedDistrictName}
              </span>
            )}
          </div>
          <h1 className="font-headline-xl text-headline-xl text-primary font-heading font-black">
            Infrastructure Dashboard
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant max-w-2xl">
            Live multi-district civic expenditure ledger, contractor accountability, and geographic progress monitoring.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-sm">
          {/* Secondary Button - Track a complaint */}
          <button
            type="button"
            onClick={onOpenTrack}
            className="h-11 px-4 border border-outline-variant/80 hover:border-primary text-primary rounded-xl font-label-md text-xs font-bold flex items-center justify-center gap-2 bg-surface-container-lowest hover:bg-surface-container-low transition-all shadow-xs"
          >
            <span className="material-symbols-outlined text-[18px] text-gov-blue">assignment</span>
            <span>Track Grievance</span>
          </button>

          {/* Segmented Control (Card vs Map) */}
          <div className="flex bg-surface-container-high p-1 rounded-xl border border-outline-variant/40 shadow-xs">
            <button
              type="button"
              onClick={() => setViewMode("card")}
              className={`flex-1 sm:w-24 py-1.5 px-3 rounded-lg font-label-md text-xs flex items-center justify-center gap-1.5 transition-all ${
                viewMode === "card"
                  ? "bg-surface text-gov-navy font-bold shadow-xs border border-outline-variant/30"
                  : "text-on-surface-variant hover:text-primary"
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">grid_view</span>
              <span>Cards</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("map")}
              className={`flex-1 sm:w-24 py-1.5 px-3 rounded-lg font-label-md text-xs flex items-center justify-center gap-1.5 transition-all ${
                viewMode === "map"
                  ? "bg-surface text-gov-navy font-bold shadow-xs border border-outline-variant/30"
                  : "text-on-surface-variant hover:text-primary"
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">map</span>
              <span>Map</span>
            </button>
          </div>
        </div>
      </div>

      {/* Filter Toolbar: District Selector Dropdown + Status Filter Pills */}
      <div className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/60 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xs">
        {/* District Dropdown Selector */}
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <label htmlFor="district-select" className="text-xs font-bold text-on-surface-variant flex items-center gap-1.5 whitespace-nowrap">
            <span className="material-symbols-outlined text-[18px] text-gov-blue">location_city</span>
            <span>Filter District:</span>
          </label>
          <div className="relative flex-1 sm:flex-none min-w-[220px]">
            <select
              id="district-select"
              value={selectedDistrictId}
              onChange={(e) => onDistrictChange && onDistrictChange(e.target.value)}
              className="w-full pl-3 pr-9 py-2 rounded-xl text-xs font-bold bg-surface-container-lowest border border-outline-variant/80 text-on-surface focus:outline-none focus:ring-2 focus:ring-gov-blue/20 cursor-pointer shadow-xs appearance-none"
            >
              <option value="">All Districts ({districts.length > 0 ? districts.map(d => d.name).join(", ") : "Pune, Varanasi, Jaipur"})</option>
              {districts.map((d) => (
                <option key={d.id} value={d.id.toString()}>
                  {d.name} ({d.state}) • Health: {d.health_score || 100}%
                </option>
              ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-on-surface-variant">
              <span className="material-symbols-outlined text-[18px]">expand_more</span>
            </div>
          </div>

          {/* Quick District Pills */}
          <div className="hidden lg:flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onDistrictChange && onDistrictChange("")}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                !selectedDistrictId
                  ? "bg-gov-navy text-white shadow-xs"
                  : "bg-surface-container-high text-on-surface-variant hover:bg-surface-container-highest"
              }`}
            >
              All
            </button>
            {districts.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => onDistrictChange && onDistrictChange(d.id.toString())}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  selectedDistrictId === d.id.toString()
                    ? "bg-gov-navy text-white shadow-xs"
                    : "bg-surface-container-high text-on-surface-variant hover:bg-surface-container-highest"
                }`}
              >
                {d.name}
              </button>
            ))}
          </div>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5 bg-surface-container-high p-1 rounded-xl self-stretch sm:self-auto overflow-x-auto">
          {["all", "ongoing", "completed", "planned"].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1 rounded-lg text-xs font-bold capitalize transition-all whitespace-nowrap ${
                statusFilter === st
                  ? "bg-surface text-gov-navy shadow-xs"
                  : "text-on-surface-variant hover:text-primary"
              }`}
            >
              {st === "all" ? `All (${projects.length})` : st}
            </button>
          ))}
        </div>
      </div>

      {/* Loading Skeleton state */}
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="bg-surface-container-lowest rounded-2xl border border-outline-variant/60 p-md flex flex-col gap-sm animate-pulse min-h-[240px] shadow-xs"
            >
              <div className="flex justify-between items-start">
                <div className="h-6 bg-surface-container-high rounded w-3/4"></div>
                <div className="h-6 bg-surface-container-high rounded-full w-20"></div>
              </div>
              <div className="h-4 bg-surface-container-high rounded w-1/2 mt-auto"></div>
              <div className="space-y-2 mt-sm">
                <div className="h-3 bg-surface-container-high rounded w-full"></div>
                <div className="h-2 bg-surface-container-high rounded-full w-full"></div>
              </div>
              <div className="h-4 bg-surface-container-high rounded w-2/3 mt-xs pt-sm"></div>
            </div>
          ))}
        </div>
      )}

      {/* Actual Network / Fetch Error state (Only on fetch failure, with Retry button) */}
      {errorMsg && !loading && (
        <div className="p-5 rounded-2xl bg-error-container text-on-error-container border border-error/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm my-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-error/15 text-error flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[24px]">cloud_off</span>
            </div>
            <div>
              <p className="font-bold text-sm text-error">{errorMsg}</p>
              <p className="text-xs text-on-error-container/80 mt-0.5">
                Backend server may be initializing. Click retry to reconnect.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={fetchProjects}
            className="px-4 py-2 bg-error text-white text-xs font-bold rounded-xl hover:bg-error/90 transition-all flex items-center justify-center gap-1.5 shadow-sm shrink-0"
          >
            <span className="material-symbols-outlined text-[16px]">refresh</span>
            <span>Retry Connection</span>
          </button>
        </div>
      )}

      {/* Map View */}
      {viewMode === "map" && !loading && !errorMsg && (
        <ProjectMap
          projects={displayedProjects}
          selectedDistrictId={selectedDistrictId}
          onSelectProject={onSelectProject}
        />
      )}

      {/* Card Grid View */}
      {viewMode === "card" && !loading && !errorMsg && (
        <>
          {displayedProjects.length === 0 ? (
            <div className="p-12 text-center bg-surface-container-lowest rounded-2xl border border-outline-variant/60 shadow-xs">
              <div className="w-14 h-14 rounded-2xl bg-surface-container-high flex items-center justify-center mx-auto mb-3 text-on-surface-variant">
                <span className="material-symbols-outlined text-3xl text-outline">
                  folder_open
                </span>
              </div>
              <h4 className="font-bold text-sm text-primary font-heading">
                No Infrastructure Schemes Found
              </h4>
              <p className="font-body-md text-body-md text-on-surface-variant max-w-md mx-auto mt-1">
                No active development projects match the selected district or status filter. Try selecting "All Districts".
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter">
              {displayedProjects.map((proj) => (
                <ProjectCard
                  key={proj.id}
                  project={proj}
                  onClick={onSelectProject}
                />
              ))}
            </div>
          )}
        </>
      )}

      {/* Floating Action Button - Report an issue */}
      <button
        type="button"
        onClick={onOpenReport}
        className="fixed bottom-24 right-margin-mobile md:bottom-margin-desktop md:right-margin-desktop bg-secondary text-on-secondary h-14 rounded-full px-lg flex items-center gap-sm shadow-lg hover:bg-secondary-fixed hover:text-on-secondary-fixed transition-all z-40 group hover:scale-105 active:scale-95"
        title="Report an issue"
      >
        <span className="material-symbols-outlined">photo_camera</span>
        <span className="font-label-md text-label-md hidden md:block group-hover:block transition-all whitespace-nowrap">
          Report an issue
        </span>
      </button>
    </div>
  );
};

export default ProjectDirectory;

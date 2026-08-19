import React, { useEffect, useMemo } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { StatusBadge } from "../common/StatusBadge";

// District approximate centers
const DISTRICT_CENTERS = {
  1: { lat: 18.5204, lng: 73.8567, zoom: 12, name: "Pune" },
  2: { lat: 25.3176, lng: 82.9739, zoom: 12, name: "Varanasi" },
  3: { lat: 26.9124, lng: 75.7873, zoom: 12, name: "Jaipur" },
};

const DEFAULT_CENTER = { lat: 22.5937, lng: 78.9629, zoom: 5 }; // India Center

// Helper component to smoothly re-center map when district filter or projects change
const MapUpdater = ({ center, zoom, bounds }) => {
  const map = useMap();

  useEffect(() => {
    if (bounds && bounds.isValid()) {
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 13, animate: true });
    } else if (center) {
      map.flyTo([center.lat, center.lng], zoom, { duration: 1.2 });
    }
  }, [center, zoom, bounds, map]);

  return null;
};

// Create custom SVG status pin icons
const createStatusPin = (status) => {
  let color = "#006781"; // default teal (ongoing)
  let innerIcon = "•";

  if (status === "completed" || status === "resolved") {
    color = "#059669"; // emerald
    innerIcon = "✓";
  } else if (status === "planned" || status === "submitted") {
    color = "#D97706"; // amber
    innerIcon = "★";
  }

  const svgHtml = `
    <div style="position: relative; width: 34px; height: 42px; display: flex; align-items: center; justify-content: center; cursor: pointer; filter: drop-shadow(0 3px 6px rgba(0,0,0,0.3));">
      <svg width="34" height="42" viewBox="0 0 34 42" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M17 0C7.61116 0 0 7.61116 0 17C0 27.5 14.5 40.5 16.2 41.8C16.7 42.1 17.3 42.1 17.8 41.8C19.5 40.5 34 27.5 34 17C34 7.61116 26.3888 0 17 0Z" fill="${color}" stroke="#FFFFFF" stroke-width="2"/>
        <circle cx="17" cy="17" r="10" fill="#FFFFFF"/>
      </svg>
      <span style="position: absolute; top: 7px; color: ${color}; font-weight: 900; font-size: 13px; line-height: 1;">
        ${innerIcon}
      </span>
    </div>
  `;

  return L.divIcon({
    html: svgHtml,
    className: "custom-project-pin",
    iconSize: [34, 42],
    iconAnchor: [17, 42],
    popupAnchor: [0, -42],
  });
};

export const ProjectMap = ({
  projects = [],
  selectedDistrictId = "",
  onSelectProject,
}) => {
  // Filter projects with valid latitude and longitude
  const validProjects = useMemo(() => {
    return projects.filter(
      (p) => typeof p.latitude === "number" && typeof p.longitude === "number" && !isNaN(p.latitude) && !isNaN(p.longitude)
    );
  }, [projects]);

  // Determine center & bounds
  const mapConfig = useMemo(() => {
    if (selectedDistrictId && DISTRICT_CENTERS[selectedDistrictId]) {
      const dist = DISTRICT_CENTERS[selectedDistrictId];
      return { center: { lat: dist.lat, lng: dist.lng }, zoom: dist.zoom, bounds: null };
    }

    if (validProjects.length > 0) {
      const latLngs = validProjects.map((p) => [p.latitude, p.longitude]);
      const bounds = L.latLngBounds(latLngs);
      return { center: null, zoom: 6, bounds };
    }

    return { center: DEFAULT_CENTER, zoom: DEFAULT_CENTER.zoom, bounds: null };
  }, [selectedDistrictId, validProjects]);

  return (
    <div className="w-full bg-surface-container-lowest border border-outline-variant/60 rounded-2xl overflow-hidden shadow-soft flex flex-col">
      {/* Map Header Status Bar */}
      <div className="px-5 py-3.5 bg-surface-container-low border-b border-outline-variant/40 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px] text-gov-blue">pin_drop</span>
          <span className="font-bold text-on-surface">
            Plotting {validProjects.length} Geographic Scheme Coordinates
          </span>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 text-[11px] font-semibold text-on-surface-variant">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-teal-600 inline-block"></span>
            <span>Ongoing</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block"></span>
            <span>Completed</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-600 inline-block"></span>
            <span>Planned</span>
          </span>
        </div>
      </div>

      {/* Leaflet Map Canvas */}
      <div className="w-full h-[520px] relative z-10">
        <MapContainer
          center={[DEFAULT_CENTER.lat, DEFAULT_CENTER.lng]}
          zoom={DEFAULT_CENTER.zoom}
          scrollWheelZoom={true}
          className="w-full h-full"
          style={{ height: "100%", width: "100%" }}
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          />

          <MapUpdater
            center={mapConfig.center}
            zoom={mapConfig.zoom}
            bounds={mapConfig.bounds}
          />

          {validProjects.map((proj) => {
            const pinIcon = createStatusPin(proj.status);
            const fundUtilPercent =
              proj.budget_allocated > 0
                ? Math.round((proj.budget_utilized / proj.budget_allocated) * 100)
                : 0;

            return (
              <Marker
                key={proj.id}
                position={[proj.latitude, proj.longitude]}
                icon={pinIcon}
              >
                <Popup className="custom-project-popup" maxWidth={320}>
                  <div className="p-1 space-y-2.5 text-on-surface font-sans">
                    {/* Header: Title and Status */}
                    <div className="border-b border-slate-100 pb-2">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-gov-blue">
                          📍 {proj.district_name || "District"} {proj.ward ? `• ${proj.ward}` : ""}
                        </span>
                        <StatusBadge status={proj.status} type="project" size="xs" />
                      </div>
                      <h4 className="font-bold text-xs text-slate-900 leading-snug line-clamp-2">
                        {proj.title}
                      </h4>
                    </div>

                    {/* Progress Bar & Financials */}
                    <div className="space-y-1.5 text-[11px]">
                      <div className="flex justify-between items-center text-slate-600">
                        <span>Physical Progress:</span>
                        <strong className="text-slate-900 font-bold">{proj.progress_percent}%</strong>
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${
                            proj.progress_percent >= 100
                              ? "bg-emerald-500"
                              : proj.progress_percent > 30
                              ? "bg-gov-teal"
                              : "bg-amber-500"
                          }`}
                          style={{ width: `${proj.progress_percent}%` }}
                        />
                      </div>

                      <div className="flex justify-between items-center text-[10px] text-slate-500 pt-1">
                        <span>Disbursed: ₹{(proj.budget_utilized / 100000).toFixed(1)}L ({fundUtilPercent}%)</span>
                        <span>Budget: ₹{(proj.budget_allocated / 100000).toFixed(1)}L</span>
                      </div>
                    </div>

                    {/* Click Action Button */}
                    {onSelectProject && (
                      <button
                        type="button"
                        onClick={() => onSelectProject(proj)}
                        className="w-full mt-2 py-1.5 px-3 rounded-lg bg-gov-navy hover:bg-gov-blue text-white text-xs font-bold transition-colors flex items-center justify-center gap-1 shadow-xs"
                      >
                        <span>Inspect Full Audit Details</span>
                        <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                      </button>
                    )}
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>
    </div>
  );
};

export default ProjectMap;

import React, { useState, useEffect } from "react";
import { adminAPI } from "../../api/client";
import { DistrictCard } from "./DistrictCard";

const CATEGORY_ICONS = {
  water: "construction",
  park: "park",
  commute: "commute",
  roads: "commute",
  infrastructure: "domain",
};

export const DashboardOverview = ({
  onSelectDistrict,
  onSelectProjectAudit,
  onNavigateToAnomalies,
}) => {
  const [briefing, setBriefing] = useState("");
  const [districts, setDistricts] = useState([]);
  const [atRiskProjects, setAtRiskProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      adminAPI.getOverviewBriefing().catch((e) => ({ data: { briefing: null } })),
      adminAPI.getDistrictsOverview().catch((e) => ({ data: [] })),
      adminAPI.getAtRiskProjects(5).catch((e) => ({ data: [] })),
    ])
      .then(([briefingRes, districtsRes, atRiskRes]) => {
        setBriefing(
          briefingRes.data?.briefing ||
            "District performance remains stable across the board, with active infrastructure progress monitored in real-time. Environmental compliance flags require priority inspection."
        );
        setDistricts(districtsRes.data || []);
        setAtRiskProjects(atRiskRes.data || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const getRiskBadge = (riskLevel) => {
    switch (riskLevel?.toLowerCase()) {
      case "high":
      case "critical":
        return (
          <span className="bg-critical/10 text-critical border border-critical/20 font-label-sm text-label-sm px-2.5 py-1 rounded-full font-bold">
            High Risk
          </span>
        );
      case "medium":
      case "med":
        return (
          <span className="bg-warning/10 text-warning border border-warning/20 font-label-sm text-label-sm px-2.5 py-1 rounded-full font-bold">
            Med Risk
          </span>
        );
      default:
        return (
          <span className="bg-surface-variant text-on-surface border border-outline-variant font-label-sm text-label-sm px-2.5 py-1 rounded-full font-semibold">
            Low Risk
          </span>
        );
    }
  };

  return (
    <div className="space-y-md">
      {/* Page Header */}
      <div className="mb-md">
        <h1 className="font-headline-xl text-headline-xl text-primary font-bold hidden md:block">
          Overview
        </h1>
        <h1 className="font-headline-lg-mobile text-headline-lg-mobile text-primary font-bold md:hidden">
          Overview
        </h1>
        <p className="font-body-md text-body-md text-on-surface-variant">
          Cross-district executive intelligence, algorithmic health indexes & risk prediction.
        </p>
      </div>

      {/* AI Briefing Card */}
      <div className="bg-primary-fixed rounded-xl p-md border border-outline-variant flex gap-md items-start shadow-xs">
        <div className="bg-surface rounded-full p-sm shadow-sm shrink-0 border border-outline-variant">
          <span
            className="material-symbols-outlined text-secondary text-2xl"
            style={{ fontVariationSettings: "'FILL' 1" }}
          >
            auto_awesome
          </span>
        </div>
        <div>
          <h2 className="font-headline-sm text-headline-sm text-on-primary-fixed font-bold mb-xs">
            Executive Morning Briefing
          </h2>
          <p className="font-body-md text-body-md text-on-primary-fixed-variant leading-relaxed">
            {briefing}
          </p>
        </div>
      </div>

      {/* District Cards Grid */}
      <section>
        <h3 className="font-headline-sm text-headline-sm text-primary font-bold mb-sm">
          District Status
        </h3>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-md animate-pulse">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="bg-surface-container-lowest rounded-xl p-md border border-outline-variant h-40"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-md">
            {districts.map((d) => (
              <DistrictCard
                key={d.district_id}
                district={d}
                onClick={onSelectDistrict}
              />
            ))}
          </div>
        )}
      </section>

      {/* At-Risk Projects Widget */}
      <section className="bg-surface-container-lowest rounded-xl p-md border border-outline-variant shadow-xs">
        <div className="flex justify-between items-center mb-md">
          <h3 className="font-headline-sm text-headline-sm text-primary font-bold">
            At-Risk Projects
          </h3>
          <button
            type="button"
            onClick={onNavigateToAnomalies}
            className="font-label-md text-label-md text-secondary hover:underline cursor-pointer font-bold"
          >
            View Anomaly Center
          </button>
        </div>

        {atRiskProjects.length === 0 ? (
          <div className="p-8 text-center text-on-surface-variant font-body-md">
            No public schemes currently exceed predictive risk thresholds.
          </div>
        ) : (
          <div className="flex flex-col gap-sm">
            {atRiskProjects.map((p) => {
              const iconName =
                CATEGORY_ICONS[p.category?.toLowerCase()] || "construction";

              return (
                <div
                  key={p.id}
                  onClick={() => onSelectProjectAudit && onSelectProjectAudit(p.id)}
                  className="flex items-center justify-between p-sm border-b border-outline-variant last:border-0 hover:bg-surface-container-low transition-colors rounded-lg cursor-pointer"
                >
                  <div className="flex items-center gap-md truncate pr-2">
                    <div className="w-10 h-10 rounded-lg bg-surface-container flex items-center justify-center border border-outline-variant shrink-0">
                      <span className="material-symbols-outlined text-on-surface-variant">
                        {iconName}
                      </span>
                    </div>
                    <div className="truncate">
                      <div className="font-label-md text-label-md text-primary font-bold truncate">
                        {p.title}
                      </div>
                      <div className="font-body-sm text-body-sm text-on-surface-variant truncate">
                        {p.district_name} • {p.reason}
                      </div>
                    </div>
                  </div>

                  <div className="shrink-0 flex items-center gap-2">
                    {getRiskBadge(p.risk_level)}
                    <span className="material-symbols-outlined text-on-surface-variant text-sm">
                      chevron_right
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

export default DashboardOverview;

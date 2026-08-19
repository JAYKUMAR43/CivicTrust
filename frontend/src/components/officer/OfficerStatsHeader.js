import React, { useState, useEffect } from "react";
import { officerAPI } from "../../api/client";

export const OfficerStatsHeader = ({ refreshKey }) => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    officerAPI
      .getStats()
      .then((res) => setStats(res.data))
      .catch((err) => console.error("Error fetching officer stats:", err))
      .finally(() => setLoading(false));
  }, [refreshKey]);

  if (loading || !stats) {
    return (
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4 animate-pulse">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="bg-surface-container-lowest border border-border-light rounded-xl p-4 h-28"
          />
        ))}
      </section>
    );
  }

  return (
    <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {/* KPI 1: Assigned */}
      <div className="bg-surface-container-lowest border border-border-light rounded-xl p-4 flex flex-col justify-between hover:bg-surface-container-low transition-colors duration-200">
        <div className="flex justify-between items-start mb-2">
          <p className="font-label-md text-label-md text-on-surface-variant font-medium">Assigned</p>
          <div className="w-8 h-8 rounded-full bg-primary-fixed/20 flex items-center justify-center">
            <span className="material-symbols-outlined text-primary text-sm">assignment</span>
          </div>
        </div>
        <p className="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg text-primary font-bold">
          {stats.assigned_count ?? 0}
        </p>
      </div>

      {/* KPI 2: Res. Rate */}
      <div className="bg-surface-container-lowest border border-border-light rounded-xl p-4 flex flex-col justify-between hover:bg-surface-container-low transition-colors duration-200">
        <div className="flex justify-between items-start mb-2">
          <p className="font-label-md text-label-md text-on-surface-variant font-medium">Res. Rate</p>
          <div className="w-8 h-8 rounded-full bg-success/20 flex items-center justify-center">
            <span className="material-symbols-outlined text-success text-sm">check_circle</span>
          </div>
        </div>
        <p className="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg text-primary font-bold">
          {stats.resolution_rate ?? 0}%
        </p>
      </div>

      {/* KPI 3: Avg Time */}
      <div className="bg-surface-container-lowest border border-border-light rounded-xl p-4 flex flex-col justify-between hover:bg-surface-container-low transition-colors duration-200">
        <div className="flex justify-between items-start mb-2">
          <p className="font-label-md text-label-md text-on-surface-variant font-medium">Avg Time</p>
          <div className="w-8 h-8 rounded-full bg-secondary-container/30 flex items-center justify-center">
            <span className="material-symbols-outlined text-secondary text-sm">schedule</span>
          </div>
        </div>
        <p className="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg text-primary font-bold">
          {stats.avg_response_time_days ?? 0}d
        </p>
      </div>

      {/* KPI 4: Overdue */}
      <div className="bg-surface-container-lowest border border-border-light rounded-xl p-4 flex flex-col justify-between hover:bg-surface-container-low transition-colors duration-200">
        <div className="flex justify-between items-start mb-2">
          <p className="font-label-md text-label-md text-on-surface-variant font-medium">Overdue</p>
          <div className="w-8 h-8 rounded-full bg-error-container/50 flex items-center justify-center">
            <span className="material-symbols-outlined text-critical text-sm">warning</span>
          </div>
        </div>
        <p
          className={`font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg font-bold ${
            stats.pending_over_7_days > 0 ? "text-critical" : "text-primary"
          }`}
        >
          {stats.pending_over_7_days ?? 0}
        </p>
      </div>
    </section>
  );
};

export default OfficerStatsHeader;

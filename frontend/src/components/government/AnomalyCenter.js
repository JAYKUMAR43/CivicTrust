import React, { useState, useEffect, useRef, useCallback } from "react";
import { adminAPI } from "../../api/client";
import { AnomalyCard } from "./AnomalyCard";
import { ANOMALY_TYPE_CONFIG } from "../common/statusConfig";

export const AnomalyCenter = ({
  onViewProjectAudit,
  onHighlightOfficer,
}) => {
  const [anomalies, setAnomalies] = useState([]);
  const [severityFilter, setSeverityFilter] = useState("all");
  const [flagTypeFilter, setFlagTypeFilter] = useState("all");
  const [showResolved, setShowResolved] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [toastMsg, setToastMsg] = useState("");
  const [scanning, setScanning] = useState(false);

  const debounceTimeout = useRef(null);

  const fetchAnomalies = useCallback((searchQuery = searchTerm) => {
    setLoading(true);
    const params = {
      severity: severityFilter !== "all" ? severityFilter : undefined,
      flag_type: flagTypeFilter !== "all" ? flagTypeFilter : undefined,
      resolved: showResolved ? undefined : false,
      search: searchQuery || undefined,
    };

    adminAPI
      .getAnomalies(params)
      .then((res) => {
        setAnomalies(res.data || []);
      })
      .catch((err) => console.error("Error loading anomalies:", err))
      .finally(() => setLoading(false));
  }, [severityFilter, flagTypeFilter, showResolved, searchTerm]);

  useEffect(() => {
    fetchAnomalies();
  }, [fetchAnomalies]);

  const handleSearchChange = (e) => {
    const val = e.target.value;
    setSearchTerm(val);
    if (debounceTimeout.current) clearTimeout(debounceTimeout.current);
    debounceTimeout.current = setTimeout(() => {
      fetchAnomalies(val);
    }, 300);
  };

  const handleResolveAnomaly = async (id) => {
    try {
      const res = await adminAPI.resolveAnomaly(id);
      setToastMsg(`Flag #FLG-${id.toString().padStart(4, "0")} marked as resolved.`);
      setTimeout(() => setToastMsg(""), 3500);

      // Update state optimistically
      setAnomalies((prev) =>
        prev.map((a) => (a.id === id ? { ...a, resolved: true, resolved_at: res.data.resolved_at, resolved_by_name: res.data.resolved_by_name } : a))
      );
    } catch (err) {
      console.error("Error resolving anomaly:", err);
      setToastMsg("Failed to resolve anomaly.");
      setTimeout(() => setToastMsg(""), 3000);
    }
  };

  const handleTriggerScan = async () => {
    setScanning(true);
    try {
      await adminAPI.runAnomalyScan();
      setToastMsg("Surveillance scan completed across all districts.");
      setTimeout(() => setToastMsg(""), 3500);
      fetchAnomalies();
    } catch (err) {
      console.error("Scan error:", err);
      setToastMsg("Anomaly scan encounter an issue.");
    } finally {
      setScanning(false);
    }
  };

  const handleViewDetails = (anomaly) => {
    if (anomaly.project_id && onViewProjectAudit) {
      onViewProjectAudit(anomaly.project_id);
    } else if (anomaly.officer_id && onHighlightOfficer) {
      onHighlightOfficer(anomaly.officer_id);
    }
  };

  const unresolvedFlags = anomalies.filter((a) => !a.resolved);
  const resolvedFlags = anomalies.filter((a) => a.resolved);

  return (
    <div className="space-y-xl pb-24">
      {/* Header */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-md mb-lg">
        <div>
          <h2 className="font-headline-xl text-headline-xl text-primary font-bold mb-xs">
            Anomaly Detection Center
          </h2>
          <p className="font-body-lg text-body-lg text-on-surface-variant">
            Surveillance radar & automated algorithmic risk flags.
          </p>
        </div>

        <button
          type="button"
          disabled={scanning}
          onClick={handleTriggerScan}
          className="bg-primary text-on-primary font-label-md text-label-md px-md py-sm rounded-lg flex items-center justify-center gap-xs hover:bg-gov-blue transition-colors font-bold shadow-xs active:scale-95 disabled:opacity-60 self-start md:self-auto"
        >
          <span className={`material-symbols-outlined text-[18px] ${scanning ? "animate-spin" : ""}`}>
            {scanning ? "progress_activity" : "radar"}
          </span>
          <span>{scanning ? "Scanning All Districts..." : "Run Diagnostic Scan"}</span>
        </button>
      </header>

      {/* Toast Feedback */}
      {toastMsg && (
        <div className="p-3 bg-success/15 border border-success/30 rounded-xl text-success font-label-md text-label-md flex items-center gap-2 animate-fadeIn shadow-xs">
          <span className="material-symbols-outlined text-[18px]">check_circle</span>
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Filter Bar */}
      <section className="bg-surface border border-outline-variant rounded-lg p-md mb-xl flex flex-col sm:flex-row gap-md items-start sm:items-center justify-between shadow-xs">
        <div className="flex flex-wrap gap-sm items-center w-full sm:w-auto">
          <span className="material-symbols-outlined text-on-surface-variant">filter_list</span>
          <span className="font-label-md text-label-md text-on-surface-variant mr-sm font-semibold">
            Filter by:
          </span>

          {/* Severity Dropdown */}
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="bg-surface-container-lowest border border-outline-variant rounded-md px-sm py-xs font-body-sm text-on-surface focus:border-secondary focus:ring-1 focus:ring-secondary outline-none min-w-[130px]"
          >
            <option value="all">All Severities</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          {/* Flag Type Dropdown */}
          <select
            value={flagTypeFilter}
            onChange={(e) => setFlagTypeFilter(e.target.value)}
            className="bg-surface-container-lowest border border-outline-variant rounded-md px-sm py-xs font-body-sm text-on-surface focus:border-secondary focus:ring-1 focus:ring-secondary outline-none min-w-[170px]"
          >
            <option value="all">All Flag Types</option>
            {Object.entries(ANOMALY_TYPE_CONFIG).map(([key, cfg]) => (
              <option key={key} value={key}>
                {cfg.title}
              </option>
            ))}
          </select>

          {/* Show Resolved Checkbox */}
          <label className="flex items-center gap-xs cursor-pointer ml-sm select-none">
            <input
              type="checkbox"
              checked={showResolved}
              onChange={(e) => setShowResolved(e.target.checked)}
              className="rounded text-secondary focus:ring-secondary border-outline-variant"
            />
            <span className="font-body-sm text-on-surface font-medium">Show Resolved</span>
          </label>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-64">
          <span className="material-symbols-outlined absolute left-sm top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">
            search
          </span>
          <input
            type="text"
            value={searchTerm}
            onChange={handleSearchChange}
            placeholder="Search ID, keyword, officer..."
            className="w-full pl-10 pr-sm py-xs bg-surface-container-lowest border border-outline-variant rounded-md font-body-sm text-on-surface focus:border-secondary focus:ring-1 focus:ring-secondary outline-none"
          />
        </div>
      </section>

      {/* Active Unresolved Anomalies */}
      <section className="mb-xl">
        <h3 className="font-headline-sm text-headline-sm text-primary font-bold mb-md flex items-center gap-xs">
          <span className="material-symbols-outlined text-critical">error</span>
          <span>Unresolved Flags</span>
          <span className="font-mono text-xs px-2 py-0.5 rounded-full bg-error-container text-critical font-bold ml-1">
            {unresolvedFlags.length}
          </span>
        </h3>

        {loading ? (
          <div className="p-12 text-center text-on-surface-variant space-y-2">
            <span className="material-symbols-outlined animate-spin text-3xl text-secondary">
              progress_activity
            </span>
            <p className="font-body-sm">Auditing algorithmic surveillance records...</p>
          </div>
        ) : unresolvedFlags.length === 0 ? (
          <div className="p-10 text-center bg-surface-container-lowest border border-outline-variant rounded-xl space-y-2">
            <span className="material-symbols-outlined text-4xl text-success">
              verified
            </span>
            <h4 className="font-headline-md text-headline-md text-primary font-bold">
              No Unresolved Anomalies
            </h4>
            <p className="font-body-md text-body-md text-on-surface-variant max-w-md mx-auto">
              All infrastructure fiscal expenditures and officer response times are operating within compliance thresholds.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-md">
            {unresolvedFlags.map((anomaly) => (
              <AnomalyCard
                key={anomaly.id}
                anomaly={anomaly}
                onResolve={handleResolveAnomaly}
                onViewDetails={handleViewDetails}
              />
            ))}
          </div>
        )}
      </section>

      {/* Recently Resolved Anomalies */}
      {(showResolved || resolvedFlags.length > 0) && (
        <section>
          <h3 className="font-headline-sm text-headline-sm text-on-surface-variant font-bold mb-md flex items-center gap-xs">
            <span className="material-symbols-outlined text-success">task_alt</span>
            <span>Recently Resolved</span>
            <span className="font-mono text-xs px-2 py-0.5 rounded-full bg-surface-container text-on-surface-variant font-bold ml-1">
              {resolvedFlags.length}
            </span>
          </h3>

          {resolvedFlags.length === 0 ? (
            <p className="text-body-sm text-on-surface-variant italic">
              No resolved anomalies found for the current query.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-sm">
              {resolvedFlags.map((anomaly) => (
                <AnomalyCard
                  key={anomaly.id}
                  anomaly={anomaly}
                  onViewDetails={handleViewDetails}
                />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};

export default AnomalyCenter;

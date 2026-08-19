import React, { useState, useEffect } from "react";
import { adminAPI } from "../../api/client";
import { StatusBadge } from "../citizen/common/StatusBadge";
import { formatCurrencyINR } from "../citizen/ProjectCard";
import { Avatar } from "../common/Avatar";
import { getAnomalyTypeTitle, getSeverityConfig, getStatusConfig } from "../common/statusConfig";

const API_BASE_URL = process.env.REACT_APP_API_URL || "http://127.0.0.1:8000";

export const ProjectAuditTrail = ({ projectId, onBack }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!projectId) return;
    setLoading(true);
    setErrorMsg("");

    adminAPI
      .getProjectAuditTrail(projectId)
      .then((res) => {
        setData(res.data);
      })
      .catch((err) => {
        console.error("Error loading project audit trail:", err);
        setErrorMsg("Failed to load project audit records.");
      })
      .finally(() => setLoading(false));
  }, [projectId]);

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="max-w-[1000px] mx-auto w-full space-y-md animate-pulse py-md">
        <div className="h-6 bg-surface-container-high rounded w-32" />
        <div className="h-40 bg-surface-container-high rounded-xl" />
        <div className="h-96 bg-surface-container-high rounded-xl" />
      </div>
    );
  }

  if (errorMsg || !data || !data.project) {
    return (
      <div className="max-w-[1000px] mx-auto w-full space-y-md py-md">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-xs text-on-surface-variant hover:text-primary font-label-md"
        >
          <span className="material-symbols-outlined text-[20px]">arrow_back</span>
          <span>Back to Dashboard</span>
        </button>

        <div className="p-4 rounded-xl bg-error-container text-critical font-body-md flex items-center gap-2">
          <span className="material-symbols-outlined">error</span>
          <span>{errorMsg || "Project audit records could not be retrieved."}</span>
        </div>
      </div>
    );
  }

  const { project, progress_logs = [], complaints = [], anomalies = [] } = data;

  const budgetAllocated = project.budget_allocated || 1;
  const budgetUtilized = project.budget_utilized || 0;
  const utilizationPct = Math.min(100, Math.round((budgetUtilized / budgetAllocated) * 100));

  // Merge events into a single chronological timeline
  const timelineEvents = [];

  anomalies.forEach((a) => {
    timelineEvents.push({
      type: "anomaly",
      date: new Date(a.created_at || Date.now()),
      rawDate: a.created_at,
      data: a,
    });
  });

  progress_logs.forEach((l) => {
    timelineEvents.push({
      type: "progress_log",
      date: new Date(l.created_at || Date.now()),
      rawDate: l.created_at,
      data: l,
    });
  });

  complaints.forEach((c) => {
    timelineEvents.push({
      type: "complaint",
      date: new Date(c.created_at || Date.now()),
      rawDate: c.created_at,
      data: c,
    });
  });

  // Sort chronological ascending (or descending for audit view)
  timelineEvents.sort((a, b) => b.date - a.date);

  return (
    <div className="max-w-[1000px] mx-auto w-full pb-24 relative">
      {/* Back Navigation Bar */}
      <div className="mb-sm print:hidden">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-xs text-on-surface-variant hover:text-primary font-label-md text-label-md transition-colors"
        >
          <span className="material-symbols-outlined text-[20px]">arrow_back</span>
          <span>Back to Overview</span>
        </button>
      </div>

      {/* Header Summary Section */}
      <div className="mb-xl bg-surface border border-outline-variant rounded-xl p-md shadow-xs">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-md mb-lg">
          <div>
            <div className="flex items-center gap-sm mb-xs flex-wrap">
              <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant font-bold">
                Project Audit Log
              </span>
              <StatusBadge status={project.status} />
              <span className="font-mono text-xs text-on-surface-variant">
                ID: PRJ-{project.id.toString().padStart(4, "0")}
              </span>
            </div>

            <h2 className="font-headline-lg text-headline-lg font-bold text-primary mb-xs">
              {project.title}
            </h2>

            <p className="font-body-sm text-body-sm text-on-surface-variant max-w-2xl leading-relaxed">
              {project.description ||
                "Complete chronological immutable record of project milestones, citizen interactions, field logs, and automated compliance flags."}
            </p>
          </div>

          <div className="flex gap-sm print:hidden shrink-0">
            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2 border border-secondary text-secondary rounded-lg font-label-md text-label-md font-bold hover:bg-secondary/5 transition-colors flex items-center gap-1.5 shadow-xs"
              title="Print or Save PDF"
            >
              <span className="material-symbols-outlined text-[18px]">print</span>
              <span>Export PDF</span>
            </button>
          </div>
        </div>

        {/* Budget Summary Bar in ₹ (Fix C) */}
        <div className="bg-surface-container-low rounded-lg p-sm border border-outline-variant/50">
          <div className="flex justify-between items-end mb-xs">
            <div className="font-label-md text-label-md font-bold text-on-surface">
              Budget Allocation
            </div>
            <div className="font-body-sm text-body-sm text-on-surface-variant">
              <span className="font-bold text-on-surface">
                {formatCurrencyINR(budgetUtilized)}
              </span>{" "}
              / {formatCurrencyINR(budgetAllocated)}
            </div>
          </div>

          <div className="w-full bg-surface-container-high h-2 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                utilizationPct > 90 ? "bg-critical" : "bg-secondary"
              }`}
              style={{ width: `${utilizationPct}%` }}
            />
          </div>

          <div className="flex justify-between mt-xs font-label-sm text-label-sm text-on-surface-variant">
            <span>{utilizationPct}% Utilized</span>
            {utilizationPct >= 80 && (
              <span className="text-warning flex items-center gap-1 font-bold">
                <span className="material-symbols-outlined text-[14px]">warning</span>
                Approaching allocation ceiling
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Timeline Stream */}
      <div className="relative before:absolute before:inset-0 before:ml-5 md:before:ml-[1.25rem] before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-outline-variant before:to-transparent">
        {timelineEvents.length === 0 ? (
          <div className="p-12 text-center text-on-surface-variant bg-surface-container-lowest border border-outline-variant rounded-xl">
            No audit milestones, inspection logs, or anomalies registered for this scheme.
          </div>
        ) : (
          timelineEvents.map((evt, idx) => {
            const formattedTime = evt.rawDate
              ? new Date(evt.rawDate).toLocaleString("en-IN", {
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "Recent";

            // 1. ANOMALY EVENT
            if (evt.type === "anomaly") {
              const a = evt.data;
              const sev = getSeverityConfig(a.severity);
              const title = getAnomalyTypeTitle(a.flag_type);

              return (
                <div
                  key={`anomaly-${a.id}-${idx}`}
                  className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active mb-8"
                >
                  <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-surface bg-error-container text-critical shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 relative z-10">
                    <span className="material-symbols-outlined text-[20px]">warning</span>
                  </div>

                  <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] bg-error-container/20 border border-critical/30 p-sm rounded-xl shadow-xs">
                    <div className="flex items-center justify-between mb-1">
                      <div className="font-label-sm text-label-sm font-bold text-critical flex items-center gap-1">
                        <span>Compliance Anomaly Detected</span>
                      </div>
                      <time className="font-label-sm text-label-sm text-critical/80">
                        {formattedTime}
                      </time>
                    </div>

                    <h4 className="font-label-md text-label-md font-bold text-primary mb-1">
                      {title}
                    </h4>

                    <div className="font-body-sm text-body-sm text-on-surface mb-2 leading-relaxed">
                      {a.ai_explanation ||
                        "Algorithmic surveillance detected variance requiring administrative verification."}
                    </div>

                    <span className="font-label-sm text-[11px] text-on-surface-variant font-mono">
                      Flag #{a.id} • Severity: {sev.label}
                    </span>
                  </div>
                </div>
              );
            }

            // 2. PROGRESS LOG EVENT
            if (evt.type === "progress_log") {
              const l = evt.data;
              const photo = l.photo_url
                ? l.photo_url.startsWith("http")
                  ? l.photo_url
                  : `${API_BASE_URL}${l.photo_url}`
                : null;

              return (
                <div
                  key={`log-${l.id}-${idx}`}
                  className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active mb-8"
                >
                  <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-surface bg-surface-variant text-on-surface-variant shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 relative z-10">
                    <span className="material-symbols-outlined text-[20px]">engineering</span>
                  </div>

                  <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] bg-surface border border-outline-variant p-sm rounded-xl shadow-xs">
                    <div className="flex items-center justify-between mb-2">
                      <div className="font-label-sm text-label-sm font-bold text-primary">
                        Field Inspection Report
                      </div>
                      <time className="font-label-sm text-label-sm text-on-surface-variant">
                        {formattedTime}
                      </time>
                    </div>

                    <div className="flex items-start gap-sm mb-3">
                      {photo && (
                        <img
                          src={photo}
                          alt="Site inspection record"
                          className="w-20 h-20 object-cover rounded-lg border border-outline-variant shrink-0"
                        />
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="bg-secondary-fixed/30 border border-secondary/20 p-2 rounded-lg text-xs text-on-secondary-fixed-variant mb-2">
                          <div className="font-bold flex items-center gap-1 mb-1 text-secondary">
                            <span className="material-symbols-outlined text-[14px]">
                              auto_awesome
                            </span>
                            <span>AI Milestone Summary</span>
                          </div>
                          <p className="leading-relaxed">
                            {l.ai_summary || l.note || "Milestone inspection logged by field officer."}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <Avatar name={l.officer?.name || "Officer"} size="sm" />
                          <span className="font-label-sm text-label-sm text-on-surface-variant truncate">
                            {l.officer?.name || "Field Officer"} (Progress: {l.progress_percent}%)
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            }

            // 3. CITIZEN COMPLAINT EVENT
            if (evt.type === "complaint") {
              const c = evt.data;
              const stg = getStatusConfig(c.status);

              return (
                <div
                  key={`complaint-${c.id}-${idx}`}
                  className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active mb-8"
                >
                  <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-surface bg-surface-variant text-secondary shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 relative z-10">
                    <span className="material-symbols-outlined text-[20px]">
                      record_voice_over
                    </span>
                  </div>

                  <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] bg-surface border border-outline-variant p-sm rounded-xl shadow-xs">
                    <div className="flex items-center justify-between mb-2">
                      <div className="font-label-sm text-label-sm font-bold text-primary">
                        Citizen Report ({c.category?.toUpperCase()})
                      </div>
                      <time className="font-label-sm text-label-sm text-on-surface-variant">
                        {formattedTime}
                      </time>
                    </div>

                    <div className="mb-2">
                      <span
                        className={`inline-flex items-center gap-1 font-label-sm text-[11px] px-2 py-0.5 rounded border font-bold mb-1.5 ${stg.badgeClass}`}
                      >
                        <span className="material-symbols-outlined text-[12px]">{stg.icon}</span>
                        <span>{stg.label}</span>
                      </span>

                      <div className="font-body-sm text-body-sm text-on-surface leading-relaxed">
                        {c.description}
                      </div>
                    </div>
                  </div>
                </div>
              );
            }

            return null;
          })
        )}
      </div>
    </div>
  );
};

export default ProjectAuditTrail;

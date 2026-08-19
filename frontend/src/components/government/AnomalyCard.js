import React from "react";
import { getAnomalyTypeTitle, getSeverityConfig } from "../common/statusConfig";

export const AnomalyCard = ({
  anomaly,
  onResolve,
  onViewDetails,
}) => {
  const {
    id,
    project_title,
    officer_name,
    flag_type,
    ai_explanation,
    severity = "high",
    created_at,
    resolved = false,
    resolved_at,
    resolved_by_name,
  } = anomaly;

  const sevConfig = getSeverityConfig(severity);
  const displayTitle = getAnomalyTypeTitle(flag_type);

  const formattedDate = created_at
    ? new Date(created_at).toLocaleDateString("en-IN", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "Recently";

  // Resolved Card Layout
  if (resolved) {
    const resolvedDateStr = resolved_at
      ? new Date(resolved_at).toLocaleDateString("en-IN", {
          month: "short",
          day: "numeric",
          year: "numeric",
        })
      : "Recently";

    return (
      <article
        onClick={() => onViewDetails && onViewDetails(anomaly)}
        className="bg-surface-container-low border border-outline-variant rounded-lg p-sm flex items-center justify-between opacity-80 hover:opacity-100 transition-all cursor-pointer"
      >
        <div className="flex items-center gap-md">
          <span className="material-symbols-outlined text-success">check_circle</span>
          <div>
            <h4 className="font-label-md text-label-md text-on-surface line-through decoration-outline-variant font-bold">
              {displayTitle} {project_title ? `— ${project_title}` : ""}
            </h4>
            <div className="flex items-center gap-xs mt-xs text-on-surface-variant flex-wrap">
              <span className="font-label-sm text-label-sm border border-outline-variant rounded px-1.5 py-0.2 font-mono">
                ID: FLG-{id.toString().padStart(4, "0")}
              </span>
              <span className="font-body-sm text-[12px]">
                • Resolved by {resolved_by_name || "Admin"} on {resolvedDateStr}
              </span>
            </div>
          </div>
        </div>
        <span className="material-symbols-outlined text-on-surface-variant">open_in_new</span>
      </article>
    );
  }

  // Unresolved Card Layout
  return (
    <article
      className={`bg-surface border ${sevConfig.borderClass} ${sevConfig.borderLeftClass} border-l-4 rounded-lg p-md flex flex-col md:flex-row gap-md shadow-xs`}
    >
      <div className="flex-1">
        {/* Header row */}
        <div className="flex items-start justify-between mb-sm flex-wrap gap-2">
          <div className="flex items-center gap-sm flex-wrap">
            <span
              className={`inline-flex items-center gap-xs px-sm py-1 rounded-full font-label-sm text-label-sm font-bold ${sevConfig.badgeClass}`}
            >
              <span className={`w-2 h-2 rounded-full ${sevConfig.dotClass}`} />
              {sevConfig.label}
            </span>
            <span className="font-body-sm text-on-surface-variant flex items-center gap-xs">
              <span className="material-symbols-outlined text-[16px]">schedule</span>
              {formattedDate}
            </span>
          </div>
          <span className="font-label-sm text-label-sm text-on-surface-variant bg-surface-container px-2 py-1 rounded-md border border-outline-variant font-mono font-bold">
            ID: FLG-{id.toString().padStart(4, "0")}
          </span>
        </div>

        {/* Title */}
        <h4 className="font-headline-md text-headline-md text-primary font-bold mb-xs">
          {displayTitle}
        </h4>

        {/* Real AI Explanation from Gemini */}
        <p className="font-body-md text-on-surface mb-md leading-relaxed">
          {ai_explanation ||
            "Algorithmic surveillance detected significant variance requiring administrative audit."}
        </p>

        {/* Context metadata pills */}
        <div className="flex items-center gap-sm flex-wrap">
          {project_title && (
            <span className="inline-flex items-center gap-xs px-sm py-1 rounded-md bg-surface-container-high border border-outline-variant font-body-sm text-on-surface">
              <span className="material-symbols-outlined text-[16px] text-primary-container">
                folder
              </span>
              Project: {project_title}
            </span>
          )}
          {officer_name && (
            <span className="inline-flex items-center gap-xs px-sm py-1 rounded-md bg-surface-container-high border border-outline-variant font-body-sm text-on-surface">
              <span className="material-symbols-outlined text-[16px] text-secondary">
                person
              </span>
              Officer: {officer_name}
            </span>
          )}
        </div>
      </div>

      {/* Action Buttons Column */}
      <div className="md:w-48 flex flex-col justify-center gap-sm md:border-l md:border-outline-variant md:pl-md mt-md md:mt-0 pt-md md:pt-0 border-t border-outline-variant shrink-0">
        <button
          type="button"
          onClick={() => onResolve && onResolve(id)}
          className="w-full py-2 px-sm bg-primary-container text-on-primary rounded-md font-label-md text-label-md hover:bg-primary transition-colors flex justify-center items-center gap-xs font-bold shadow-xs active:scale-95"
        >
          <span className="material-symbols-outlined text-[18px]">check_circle</span>
          <span>Mark Resolved</span>
        </button>

        <button
          type="button"
          onClick={() => onViewDetails && onViewDetails(anomaly)}
          className="w-full py-2 px-sm bg-transparent text-primary-container border border-primary-container rounded-md font-label-md text-label-md hover:bg-surface-container-high transition-colors flex justify-center items-center gap-xs font-semibold"
        >
          <span className="material-symbols-outlined text-[18px]">open_in_new</span>
          <span>View Details</span>
        </button>
      </div>
    </article>
  );
};

export default AnomalyCard;

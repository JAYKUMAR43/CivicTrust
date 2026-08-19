import React from "react";

export const StatusBadge = ({ status, type = "status", size = "sm" }) => {
  const s = String(status || "").toLowerCase();

  let styles = "bg-slate-100 text-slate-700 border-slate-200";
  let label = status || "Unknown";

  if (type === "status" || type === "complaint") {
    switch (s) {
      case "submitted":
        styles = "bg-blue-50 text-blue-700 border-blue-200";
        label = "Submitted";
        break;
      case "under_review":
        styles = "bg-purple-50 text-purple-700 border-purple-200";
        label = "Under Review";
        break;
      case "in_progress":
        styles = "bg-amber-50 text-amber-700 border-amber-200";
        label = "In Progress";
        break;
      case "resolved":
        styles = "bg-emerald-50 text-emerald-700 border-emerald-200";
        label = "Resolved";
        break;
      default:
        styles = "bg-slate-50 text-slate-700 border-slate-200";
        label = status;
    }
  } else if (type === "project") {
    switch (s) {
      case "planned":
        styles = "bg-sky-50 text-sky-700 border-sky-200";
        label = "Planned";
        break;
      case "ongoing":
        styles = "bg-indigo-50 text-indigo-700 border-indigo-200";
        label = "Ongoing";
        break;
      case "completed":
        styles = "bg-emerald-50 text-emerald-700 border-emerald-200";
        label = "Completed";
        break;
      default:
        styles = "bg-slate-50 text-slate-700 border-slate-200";
        label = status;
    }
  } else if (type === "severity") {
    switch (s) {
      case "high":
        styles = "bg-red-50 text-red-700 border-red-200 animate-pulse-subtle font-semibold";
        label = "High Risk";
        break;
      case "medium":
        styles = "bg-amber-50 text-amber-700 border-amber-200 font-semibold";
        label = "Medium Risk";
        break;
      case "low":
        styles = "bg-blue-50 text-blue-700 border-blue-200 font-semibold";
        label = "Low Risk";
        break;
      default:
        styles = "bg-slate-50 text-slate-700 border-slate-200";
        label = status;
    }
  }

  const sizeClasses =
    size === "xs"
      ? "text-xs px-2 py-0.5"
      : size === "md"
      ? "text-sm px-3 py-1.5"
      : "text-xs px-2.5 py-1";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium tracking-wide transition-colors ${sizeClasses} ${styles}`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          s === "resolved" || s === "completed"
            ? "bg-emerald-500"
            : s === "high"
            ? "bg-red-500"
            : s === "medium" || s === "in_progress"
            ? "bg-amber-500"
            : "bg-blue-500"
        }`}
      />
      {label}
    </span>
  );
};

export default StatusBadge;

/**
 * Standardized status configurations across Citizen, Officer, and Government panels.
 * Single source of truth for labels, icons, anomaly types, severity tokens, and branding.
 */

export const APP_NAME = process.env.REACT_APP_NAME || process.env.NEXT_PUBLIC_APP_NAME || "CivicTrust";

export const STATUS_STAGES = [
  {
    key: "submitted",
    label: "Submitted",
    subtext: "Grievance lodged & AI logged",
    color: "#F4B400",
    icon: "inventory_2",
    bgClass: "bg-pending/10",
    textClass: "text-pending",
    borderClass: "border-pending/20",
    badgeClass: "bg-surface-container-high text-primary",
    order: 0,
  },
  {
    key: "under_review",
    label: "Under Review",
    subtext: "Assigned to field officer",
    color: "#006781",
    icon: "schedule",
    bgClass: "bg-tertiary-fixed/30",
    textClass: "text-on-tertiary-fixed-variant",
    borderClass: "border-tertiary-fixed",
    badgeClass: "bg-tertiary-fixed text-on-tertiary-fixed",
    order: 1,
  },
  {
    key: "in_progress",
    label: "In Progress",
    subtext: "Maintenance crew dispatched",
    color: "#006781",
    icon: "pending",
    bgClass: "bg-secondary-container/20",
    textClass: "text-on-secondary-container",
    borderClass: "border-secondary/20",
    badgeClass: "bg-secondary-container text-on-secondary-container",
    order: 2,
  },
  {
    key: "resolved",
    label: "Resolved",
    subtext: "Remediation verified on ground",
    color: "#2ECC71",
    icon: "check_circle",
    bgClass: "bg-success/20",
    textClass: "text-success",
    borderClass: "border-success/30",
    badgeClass: "bg-success/20 text-success",
    order: 3,
  },
];

export const statusConfig = STATUS_STAGES.reduce((acc, stage) => {
  acc[stage.key] = stage;
  return acc;
}, {});

export const getStatusConfig = (rawStatus) => {
  if (!rawStatus) return STATUS_STAGES[0];
  const norm = rawStatus.toLowerCase().replace(/[\s-]/g, "_");
  if (statusConfig[norm]) return statusConfig[norm];
  if (norm === "new") return statusConfig["submitted"];
  if (norm === "ongoing") return statusConfig["in_progress"];
  if (norm === "completed") return statusConfig["resolved"];
  return {
    key: norm,
    label: rawStatus,
    subtext: "Active status",
    color: "#74777f",
    icon: "info",
    bgClass: "bg-surface-container",
    textClass: "text-on-surface-variant",
    borderClass: "border-outline-variant",
    badgeClass: "bg-surface-container text-on-surface-variant",
    order: -1,
  };
};

/**
 * Anomaly Types mapping strictly aligned to backend AnomalyFlag.flag_type enum (Fix D)
 */
export const ANOMALY_TYPE_CONFIG = {
  budget_progress_mismatch: {
    title: "Budget-Progress Mismatch",
    icon: "trending_down",
    defaultSeverity: "high",
    category: "Fiscal Anomaly",
  },
  completed_with_open_complaints: {
    title: "Completed With Open Complaints",
    icon: "assignment_late",
    defaultSeverity: "high",
    category: "Audit Anomaly",
  },
  officer_outlier_response_time: {
    title: "Officer Response Time Outlier",
    icon: "timer_off",
    defaultSeverity: "medium",
    category: "SLA Anomaly",
  },
  unverified_resolution: {
    title: "Unverified Resolution",
    icon: "hide_image",
    defaultSeverity: "high",
    category: "Quality Anomaly",
  },
};

export const getAnomalyTypeTitle = (flagType) => {
  if (!flagType) return "System Diagnostic Anomaly";
  const norm = flagType.toLowerCase().replace(/[\s-]/g, "_");
  if (ANOMALY_TYPE_CONFIG[norm]) {
    return ANOMALY_TYPE_CONFIG[norm].title;
  }
  return flagType
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
};

/**
 * Standardized Severity mapping across cards & filters (Fix E)
 */
export const SEVERITY_CONFIG = {
  high: {
    label: "High",
    badgeClass: "bg-error-container text-critical border border-critical/20",
    dotClass: "bg-critical",
    borderClass: "border-critical",
    borderLeftClass: "border-l-critical",
  },
  critical: {
    label: "Critical",
    badgeClass: "bg-error-container text-critical border border-critical/20",
    dotClass: "bg-critical",
    borderClass: "border-critical",
    borderLeftClass: "border-l-critical",
  },
  medium: {
    label: "Medium",
    badgeClass: "bg-amber-50 text-amber-900 border border-warning/30",
    dotClass: "bg-warning",
    borderClass: "border-warning/50",
    borderLeftClass: "border-l-warning",
  },
  warning: {
    label: "Medium",
    badgeClass: "bg-amber-50 text-amber-900 border border-warning/30",
    dotClass: "bg-warning",
    borderClass: "border-warning/50",
    borderLeftClass: "border-l-warning",
  },
  amber: {
    label: "Medium",
    badgeClass: "bg-amber-50 text-amber-900 border border-warning/30",
    dotClass: "bg-warning",
    borderClass: "border-warning/50",
    borderLeftClass: "border-l-warning",
  },
  low: {
    label: "Low",
    badgeClass: "bg-surface-variant text-on-surface border border-outline-variant",
    dotClass: "bg-surface-variant",
    borderClass: "border-outline-variant",
    borderLeftClass: "border-l-secondary",
  },
  info: {
    label: "Low",
    badgeClass: "bg-surface-variant text-on-surface border border-outline-variant",
    dotClass: "bg-surface-variant",
    borderClass: "border-outline-variant",
    borderLeftClass: "border-l-secondary",
  },
};

export const getSeverityConfig = (sev) => {
  const norm = (sev || "medium").toLowerCase();
  return SEVERITY_CONFIG[norm] || SEVERITY_CONFIG["medium"];
};

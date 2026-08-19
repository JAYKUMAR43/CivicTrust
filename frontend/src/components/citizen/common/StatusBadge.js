import React from "react";
import { getStatusConfig } from "../../common/statusConfig";

export const StatusBadge = ({ status, className = "" }) => {
  const config = getStatusConfig(status);

  return (
    <span
      className={`shrink-0 ${config.badgeClass} font-label-sm text-label-sm px-sm py-xs rounded-full inline-flex items-center gap-xs font-semibold ${className}`}
    >
      <span className="material-symbols-outlined text-[14px]">{config.icon}</span>
      <span>{config.label}</span>
    </span>
  );
};

export default StatusBadge;

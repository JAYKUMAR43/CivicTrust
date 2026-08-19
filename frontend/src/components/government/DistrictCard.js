import React from "react";

export const DistrictCard = ({ district, onClick }) => {
  const {
    district_id,
    name,
    health_score = 100,
    total_projects = 0,
    total_complaints = 0,
    resolved_complaints = 0,
  } = district;

  const openComplaintsCount = Math.max(0, total_complaints - resolved_complaints);
  const score = Math.round(health_score);

  const getScoreBadge = () => {
    if (score >= 70) {
      return {
        className: "bg-success/20 text-success border-success/30",
        icon: "check_circle",
      };
    }
    if (score >= 40) {
      return {
        className: "bg-warning/20 text-warning border-warning/30",
        icon: "warning",
      };
    }
    return {
      className: "bg-critical/20 text-critical border-critical/30",
      icon: "error",
    };
  };

  const badge = getScoreBadge();

  return (
    <div
      onClick={() => onClick && onClick(district)}
      className="bg-surface-container-lowest rounded-xl p-md border border-outline-variant hover:bg-surface-container-low transition-all cursor-pointer shadow-xs hover:shadow-md flex flex-col justify-between"
    >
      <div className="flex justify-between items-start mb-md">
        <div>
          <h4 className="font-headline-md text-headline-md text-primary font-bold">
            {name}
          </h4>
          <span className="font-label-sm text-label-sm text-on-surface-variant">
            ID: DIST-{district_id?.toString().padStart(2, "0") || "01"}
          </span>
        </div>

        <div
          className={`${badge.className} font-label-md text-label-md px-3 py-1 rounded-full border flex items-center gap-xs font-bold`}
        >
          <span className="material-symbols-outlined text-[16px]">{badge.icon}</span>
          <span>{score}</span>
        </div>
      </div>

      <div className="flex gap-md border-t border-outline-variant pt-sm mt-sm">
        <div className="flex-1">
          <div className="font-label-sm text-label-sm text-on-surface-variant font-medium">
            Open Complaints
          </div>
          <div className="font-headline-sm text-headline-sm text-primary font-bold mt-0.5">
            {openComplaintsCount}
          </div>
        </div>
        <div className="w-px bg-outline-variant" />
        <div className="flex-1">
          <div className="font-label-sm text-label-sm text-on-surface-variant font-medium">
            Active Projects
          </div>
          <div className="font-headline-sm text-headline-sm text-primary font-bold mt-0.5">
            {total_projects}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DistrictCard;

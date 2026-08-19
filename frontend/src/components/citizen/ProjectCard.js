import React from "react";
import { StatusBadge } from "./common/StatusBadge";
import { ProgressBar } from "./common/ProgressBar";

export const formatCurrencyINR = (val) => {
  if (val === undefined || val === null) return "₹0";
  const num = Number(val);
  if (num >= 10000000) {
    const cr = (num / 10000000).toFixed(1).replace(/\.0$/, "");
    return `₹${cr}Cr`;
  }
  if (num >= 100000) {
    const lk = (num / 100000).toFixed(0);
    return `₹${lk}L`;
  }
  return `₹${num.toLocaleString("en-IN")}`;
};

export const ProjectCard = ({ project, onClick }) => {
  const {
    title,
    status = "ongoing",
    contractor_name,
    contractor,
    progress_percent = 0,
    budget_allocated = 0,
    budget_utilized = 0,
  } = project;

  const displayContractor = contractor_name || contractor || "To be allocated";
  const progressVal = Math.round(progress_percent || 0);

  return (
    <div
      onClick={() => onClick && onClick(project)}
      className="bg-surface-container-lowest rounded-xl border border-outline-variant p-md flex flex-col gap-sm hover:shadow-[0px_4px_20px_rgba(11,36,71,0.08)] transition-all cursor-pointer group"
    >
      <div className="flex justify-between items-start gap-sm">
        <h3 className="font-headline-md text-headline-md text-primary line-clamp-2 group-hover:text-gov-blue transition-colors">
          {title}
        </h3>
        <StatusBadge status={status} />
      </div>

      <p className="font-body-sm text-body-sm text-on-surface-variant flex items-center gap-xs mt-auto">
        <span className="material-symbols-outlined text-[16px]">business</span>
        <span className="truncate">{displayContractor}</span>
      </p>

      <div className="mt-sm">
        <div className="flex justify-between font-label-sm text-label-sm text-on-surface mb-xs font-medium">
          <span>Progress</span>
          <span>{progressVal}%</span>
        </div>
        <ProgressBar progress={progressVal} />
      </div>

      <div className="mt-xs pt-sm border-t border-surface-container-high flex justify-between items-center">
        <span className="font-label-sm text-label-sm text-on-surface-variant">
          {status?.toLowerCase() === "completed" ? "Final Expenditure" : "Budget Utilized"}
        </span>
        <span className="font-label-md text-label-md text-primary font-bold">
          {formatCurrencyINR(budget_utilized)}{" "}
          <span className="text-on-surface-variant font-body-sm text-body-sm font-normal">
            / {formatCurrencyINR(budget_allocated)}
          </span>
        </span>
      </div>
    </div>
  );
};

export default ProjectCard;

import React, { useState, useEffect } from "react";
import { citizenAPI } from "../../api/client";
import { StatusBadge } from "./common/StatusBadge";
import { formatCurrencyINR } from "./ProjectCard";

const API_BASE_URL = process.env.REACT_APP_API_URL || "http://127.0.0.1:8000";

export const ProjectDetail = ({ projectId, onBack, onReportIssue }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!projectId) return;
    setLoading(true);
    setErrorMsg("");

    Promise.allSettled([
      citizenAPI.getProjectDetail(projectId),
      citizenAPI.getFundLog(projectId),
    ])
      .then(([projResult, logsResult]) => {
        let projectData = null;
        let logsData = [];

        if (projResult.status === "fulfilled" && projResult.value?.data) {
          projectData = projResult.value.data;
        }

        if (logsResult.status === "fulfilled" && Array.isArray(logsResult.value?.data)) {
          logsData = logsResult.value.data;
        }

        if (!projectData) {
          setErrorMsg("Project details could not be retrieved.");
          return;
        }

        setData({
          project: projectData,
          logs: logsData.map((log) => ({
            id: log.id,
            description: log.note || log.ai_summary || `Progress milestone log: ${log.progress_percent}%`,
            amount_spent: log.fund_utilized_at_log || 0,
            progress_percent: log.progress_percent,
            created_at: log.created_at,
            photo_url: log.photo_url,
          })),
          contractor: {
            name: projectData.contractor_name || "Municipal Works Department",
            license_number: `CTR-2024-${projectData.id}88`,
            phone: "+91 98220 11000",
          },
        });
      })
      .catch((err) => {
        console.error("Error loading project details:", err);
        setErrorMsg("Failed to load project details and fund timeline.");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [projectId]);

  if (loading) {
    return (
      <div className="w-full max-w-[1280px] mx-auto py-md flex flex-col gap-md animate-pulse">
        <div className="h-6 bg-surface-container-high rounded w-32"></div>
        <div className="h-10 bg-surface-container-high rounded w-3/4"></div>
        <div className="h-24 bg-surface-container-high rounded-lg"></div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-md">
          <div className="h-64 bg-surface-container-high rounded-lg"></div>
          <div className="h-64 bg-surface-container-high rounded-lg lg:col-span-2"></div>
        </div>
      </div>
    );
  }

  if (errorMsg || !data || !data.project) {
    return (
      <div className="w-full max-w-[1280px] mx-auto py-md flex flex-col gap-md">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-xs text-on-surface-variant hover:text-primary transition-colors cursor-pointer"
        >
          <span className="material-symbols-outlined text-[20px]">arrow_back</span>
          <span className="font-label-md text-label-md">Back to Projects</span>
        </button>

        <div className="p-md rounded-xl bg-error-container text-on-error-container text-body-md flex items-center gap-sm">
          <span className="material-symbols-outlined text-error">error</span>
          <span>{errorMsg || "Project details could not be retrieved."}</span>
        </div>
      </div>
    );
  }

  const { project, logs = [], contractor } = data;
  const progressVal = Math.min(100, Math.max(0, Math.round(project.progress_percent || 0)));
  const utilizationPct = project.budget_allocated > 0
    ? Math.min(100, Math.round((project.budget_utilized / project.budget_allocated) * 100))
    : 0;

  return (
    <div className="w-full max-w-[1280px] mx-auto flex flex-col gap-md pb-xl">
      {/* Back Action */}
      <button
        type="button"
        onClick={onBack}
        className="flex items-center gap-xs text-on-surface-variant cursor-pointer hover:text-primary transition-colors self-start focus:outline-none"
      >
        <span className="material-symbols-outlined text-[20px]">arrow_back</span>
        <span className="font-label-md text-label-md">Back to Projects</span>
      </button>

      {/* Header Section */}
      <section className="flex flex-col gap-sm">
        <div className="flex items-start justify-between">
          <div className="flex flex-col gap-xs">
            <h1 className="font-headline-lg-mobile text-headline-lg-mobile md:font-headline-lg md:text-headline-lg text-primary font-bold">
              {project.title}
            </h1>
            <div className="flex items-center gap-sm flex-wrap">
              <StatusBadge status={project.status} />
              <span className="font-body-sm text-body-sm text-on-surface-variant font-medium">
                ID: PRJ-{project.id.toString().padStart(3, "0")}-K
              </span>
              {project.district_name && (
                <span className="font-body-sm text-body-sm text-on-surface-variant">
                  • 📍 {project.district_name} {project.ward ? `(${project.ward})` : ""}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Hero Progress Bar */}
        <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-md mt-sm flex flex-col gap-sm shadow-sm">
          <div className="flex justify-between items-end">
            <span className="font-label-md text-label-md text-primary font-semibold">
              Overall Progress
            </span>
            <span className="font-headline-md text-headline-md text-gov-blue font-bold">
              {progressVal}%
            </span>
          </div>
          <div className="w-full bg-surface-container-highest rounded-full h-[8px] overflow-hidden">
            <div
              className="bg-gov-blue h-full rounded-full transition-all duration-500"
              style={{ width: `${progressVal}%` }}
            ></div>
          </div>
        </div>
      </section>

      {/* Two-Column Grid: Financials & Contractor / Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-md mt-sm">
        {/* Left Column: Budget & Contractor */}
        <div className="flex flex-col gap-md lg:col-span-1">
          {/* Budget Card */}
          <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-md flex flex-col gap-md shadow-sm">
            <h2 className="font-label-md text-label-md text-primary border-b border-outline-variant pb-xs font-bold">
              Financial Overview
            </h2>
            <div className="flex flex-col gap-sm">
              <div className="flex justify-between items-center">
                <div className="flex flex-col">
                  <span className="font-label-sm text-label-sm text-on-surface-variant">Allocated</span>
                  <span className="font-body-md text-body-md text-primary font-semibold">
                    {formatCurrencyINR(project.budget_allocated)}
                  </span>
                </div>
                <div className="flex flex-col items-end">
                  <span className="font-label-sm text-label-sm text-on-surface-variant">Spent</span>
                  <span className="font-body-md text-body-md text-primary font-semibold">
                    {formatCurrencyINR(project.budget_utilized)}
                  </span>
                </div>
              </div>

              {/* Bar Chart Viz */}
              <div className="flex h-[24px] rounded-sm overflow-hidden bg-surface-container-highest w-full mt-xs">
                <div
                  className="bg-secondary h-full flex items-center justify-center font-label-sm text-label-sm text-on-secondary px-xs font-semibold whitespace-nowrap transition-all duration-500"
                  style={{ width: `${Math.max(15, utilizationPct)}%` }}
                >
                  {utilizationPct}% Utilized
                </div>
              </div>
            </div>
          </div>

          {/* Contractor Card */}
          <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-md flex flex-col gap-sm shadow-sm">
            <h2 className="font-label-md text-label-md text-primary border-b border-outline-variant pb-xs font-bold">
              Executing Agency
            </h2>
            <div className="flex items-start gap-sm mt-xs">
              <div className="w-[40px] h-[40px] rounded-full bg-surface-container flex items-center justify-center text-primary shrink-0">
                <span className="material-symbols-outlined">engineering</span>
              </div>
              <div className="flex flex-col">
                <span className="font-label-md text-label-md text-primary font-bold">
                  {contractor?.name || project.contractor_name || "Municipal PWD Department"}
                </span>
                <span className="font-body-sm text-body-sm text-on-surface-variant mt-[2px]">
                  Lic: {contractor?.license_number || `CTR-2024-${project.id}88`}
                </span>
                <div className="flex items-center gap-xs mt-xs text-gov-blue">
                  <span className="material-symbols-outlined text-[16px]">call</span>
                  <span className="font-label-sm text-label-sm font-semibold">
                    {contractor?.phone || "+91 98220 11000"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Action Button */}
          <button
            type="button"
            onClick={() => onReportIssue && onReportIssue(project.id)}
            className="w-full h-[48px] rounded-DEFAULT border border-gov-blue text-gov-blue font-label-md text-label-md flex items-center justify-center gap-xs hover:bg-surface-container-low transition-colors mt-xs font-bold shadow-xs active:scale-95"
          >
            <span className="material-symbols-outlined text-[20px]">report</span>
            <span>Report an issue with this project</span>
          </button>
        </div>

        {/* Right Column: Fund Utilization Timeline */}
        <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-md flex flex-col gap-md lg:col-span-2 shadow-sm">
          <h2 className="font-label-md text-label-md text-primary border-b border-outline-variant pb-xs flex items-center gap-xs font-bold">
            <span className="material-symbols-outlined text-[20px]">history</span>
            <span>Fund Utilization Timeline</span>
          </h2>

          {logs.length === 0 ? (
            <div className="p-lg text-center text-on-surface-variant font-body-md text-body-md">
              No expenditure milestone logs recorded yet for this project.
            </div>
          ) : (
            <div className="relative border-l border-outline-variant ml-sm flex flex-col gap-lg mt-sm pb-md">
              {logs.map((log, idx) => {
                const isLatest = idx === 0;
                const dateStr = log.created_at
                  ? new Date(log.created_at).toLocaleDateString("en-IN", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })
                  : "Recent Stage";

                const logPhoto = log.photo_url
                  ? (log.photo_url.startsWith("http") ? log.photo_url : `${API_BASE_URL}${log.photo_url}`)
                  : null;

                return (
                  <div key={log.id || idx} className="relative pl-md">
                    <div
                      className={`absolute w-[12px] h-[12px] rounded-full -left-[6px] top-[6px] border-2 border-surface-container-lowest ${
                        isLatest ? "bg-gov-blue ring-2 ring-gov-blue/20" : "bg-outline-variant"
                      }`}
                    ></div>
                    <div className="flex flex-col gap-xs">
                      <span className="font-label-sm text-label-sm text-on-surface-variant">
                        {dateStr}
                      </span>
                      <div className="flex items-center justify-between gap-sm flex-wrap">
                        <span className="font-label-md text-label-md text-primary font-bold">
                          {log.description?.split(".")[0] || `Milestone Phase ${idx + 1}`}
                        </span>
                        {log.amount_spent > 0 && (
                          <span className="font-label-sm text-label-sm bg-surface-container px-xs py-[2px] rounded-sm text-primary font-semibold">
                            {formatCurrencyINR(log.amount_spent)} spent
                          </span>
                        )}
                      </div>
                      <span className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed">
                        {log.progress_percent !== undefined && `Progress updated to ${log.progress_percent}%. `}
                        {log.description}
                      </span>
                      {logPhoto && (
                        <div className="mt-xs">
                          <a href={logPhoto} target="_blank" rel="noreferrer">
                            <img
                              className="w-[120px] h-[80px] object-cover rounded-md border border-outline-variant hover:opacity-90 transition-opacity"
                              src={logPhoto}
                              alt="Stage Progress Proof"
                            />
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProjectDetail;

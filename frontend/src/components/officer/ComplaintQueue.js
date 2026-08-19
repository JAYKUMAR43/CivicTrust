import React, { useState, useEffect, useCallback } from "react";
import { officerAPI } from "../../api/client";
import { getStatusConfig } from "../common/statusConfig";
import { StatusUpdateModal } from "./StatusUpdateModal";

const CATEGORY_ICONS = {
  water: "water_drop",
  roads: "edit_road",
  electricity: "electric_bolt",
  sanitation: "recycling",
  other: "report_problem",
  park: "park",
};

export const ComplaintQueue = ({ onStatusChanged }) => {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [toastMsg, setToastMsg] = useState("");

  const fetchComplaints = useCallback(() => {
    setLoading(true);
    const params = {};
    if (statusFilter) params.status_filter = statusFilter;

    officerAPI
      .getAssignedComplaints(params)
      .then((res) => setComplaints(res.data))
      .catch((err) => console.error("Error loading assigned complaints:", err))
      .finally(() => setLoading(false));
  }, [statusFilter]);

  useEffect(() => {
    fetchComplaints();
  }, [fetchComplaints]);

  const handleStatusUpdateSuccess = (updatedComplaint) => {
    setToastMsg(`Grievance ${updatedComplaint.tracking_id || ""} status updated.`);
    setTimeout(() => setToastMsg(""), 3500);
    fetchComplaints();
    if (onStatusChanged) onStatusChanged();
  };

  const getSeverityBadge = (severity) => {
    switch (severity?.toLowerCase()) {
      case "high":
      case "critical":
        return (
          <span className="inline-flex items-center rounded-full bg-error-container/30 px-2 py-0.5 font-label-sm text-label-sm text-critical font-bold">
            High
          </span>
        );
      case "medium":
      case "med":
        return (
          <span className="inline-flex items-center rounded-full bg-pending/20 px-2 py-0.5 font-label-sm text-label-sm text-on-tertiary-fixed-variant font-medium">
            Med
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center rounded-full bg-secondary/10 px-2 py-0.5 font-label-sm text-label-sm text-secondary font-medium">
            Low
          </span>
        );
    }
  };

  return (
    <section className="space-y-4">
      {/* Queue Header & Filters */}
      <div className="flex justify-between items-center border-b border-border-light pb-2">
        <div className="flex items-center gap-2">
          <h2 className="font-headline-md text-headline-md text-primary font-bold">
            Active Queue
          </h2>
          <span className="font-label-sm text-label-sm px-2 py-0.5 rounded-full bg-surface-container text-primary font-mono font-bold">
            {complaints.length}
          </span>
        </div>

        {/* Filter buttons */}
        <div className="flex items-center gap-1.5 overflow-x-auto">
          <button
            type="button"
            onClick={() => setStatusFilter("")}
            className={`px-2.5 py-1 rounded-lg text-xs font-label-sm transition-colors ${
              !statusFilter
                ? "bg-primary text-on-primary font-bold"
                : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container"
            }`}
          >
            All
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("submitted")}
            className={`px-2.5 py-1 rounded-lg text-xs font-label-sm transition-colors ${
              statusFilter === "submitted"
                ? "bg-pending text-on-primary font-bold"
                : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container"
            }`}
          >
            Submitted
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("in_progress")}
            className={`px-2.5 py-1 rounded-lg text-xs font-label-sm transition-colors ${
              statusFilter === "in_progress"
                ? "bg-secondary text-on-primary font-bold"
                : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container"
            }`}
          >
            In Progress
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("resolved")}
            className={`px-2.5 py-1 rounded-lg text-xs font-label-sm transition-colors ${
              statusFilter === "resolved"
                ? "bg-success text-on-primary font-bold"
                : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container"
            }`}
          >
            Resolved
          </button>
        </div>
      </div>

      {/* Toast feedback */}
      {toastMsg && (
        <div className="p-3 bg-success/15 border border-success/30 rounded-xl text-success font-label-md text-label-md flex items-center gap-2 animate-fadeIn">
          <span className="material-symbols-outlined text-[18px]">check_circle</span>
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Queue List Container */}
      <div className="bg-surface-container-lowest border border-border-light rounded-xl overflow-hidden shadow-sm">
        {loading ? (
          <div className="p-8 text-center space-y-2">
            <span className="material-symbols-outlined animate-spin text-secondary text-3xl">
              progress_activity
            </span>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              Loading active assigned queue...
            </p>
          </div>
        ) : complaints.length === 0 ? (
          <div className="p-10 text-center text-on-surface-variant space-y-2">
            <span className="material-symbols-outlined text-4xl text-outline">
              task_alt
            </span>
            <p className="font-body-md text-body-md text-primary font-semibold">
              Queue is clear
            </p>
            <p className="font-body-sm text-body-sm">
              No assigned complaints currently matching this filter.
            </p>
          </div>
        ) : (
          complaints.map((c) => {
            const isHigh =
              c.ai_severity?.toLowerCase() === "high" ||
              c.ai_severity?.toLowerCase() === "critical";
            const stgConfig = getStatusConfig(c.status);
            const catIcon =
              CATEGORY_ICONS[c.category?.toLowerCase()] || "report_problem";

            return (
              <div
                key={c.id}
                onClick={() => setSelectedComplaint(c)}
                className={`group border-l-4 ${
                  isHigh ? "border-l-critical" : "border-l-transparent"
                } border-b border-border-light p-4 flex flex-col md:flex-row md:items-center gap-4 hover:bg-surface-container-low transition-colors cursor-pointer last:border-b-0`}
              >
                {/* Category Icon Tile */}
                <div className="flex-shrink-0 flex items-center justify-center w-10 h-10 rounded-lg bg-surface-container">
                  <span className="material-symbols-outlined text-on-surface-variant">
                    {catIcon}
                  </span>
                </div>

                {/* Main Summary */}
                <div className="flex-grow min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className="font-mono text-xs font-bold text-secondary">
                      {c.tracking_id || `#${c.id}`}
                    </span>
                    <h3 className="font-label-md text-label-md text-on-surface truncate font-semibold">
                      {c.category?.toUpperCase()} — {c.description?.slice(0, 60)}
                      {c.description?.length > 60 ? "..." : ""}
                    </h3>
                    {getSeverityBadge(c.ai_severity)}
                  </div>

                  <div className="flex items-center gap-3 text-on-surface-variant font-label-sm text-label-sm flex-wrap">
                    <span className="flex items-center gap-1">
                      <span className="material-symbols-outlined text-[14px]">
                        location_on
                      </span>
                      <span className="truncate max-w-[180px]">
                        {c.district_name || "Jurisdiction Ward"}
                      </span>
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="material-symbols-outlined text-[14px]">
                        schedule
                      </span>
                      <span>
                        {c.created_at
                          ? new Date(c.created_at).toLocaleDateString("en-IN", {
                              month: "short",
                              day: "numeric",
                            })
                          : "Recent"}
                      </span>
                    </span>
                  </div>
                </div>

                {/* Status Pill & Arrow */}
                <div className="flex-shrink-0 mt-2 md:mt-0 flex justify-between md:justify-end items-center md:w-36">
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-1 font-label-sm text-label-sm border ${stgConfig.bgClass} ${stgConfig.textClass} ${stgConfig.borderClass} font-semibold`}
                  >
                    {stgConfig.label}
                  </span>
                  <span className="material-symbols-outlined text-on-surface-variant opacity-0 group-hover:opacity-100 transition-opacity md:ml-3">
                    chevron_right
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Status Update Modal */}
      {selectedComplaint && (
        <StatusUpdateModal
          complaint={selectedComplaint}
          onClose={() => setSelectedComplaint(null)}
          onSuccess={handleStatusUpdateSuccess}
        />
      )}
    </section>
  );
};

export default ComplaintQueue;

import React, { useState, useEffect, useCallback } from "react";
import { citizenAPI } from "../../api/client";

const API_BASE_URL = process.env.REACT_APP_API_URL || "http://127.0.0.1:8000";

const STAGES = [
  { key: "submitted", label: "Submitted", defaultSubtext: "Grievance lodged & AI logged" },
  { key: "under_review", label: "Under Review", defaultSubtext: "Assigned to field officer" },
  { key: "in_progress", label: "In Progress", defaultSubtext: "Maintenance crew dispatched" },
  { key: "resolved", label: "Resolved", defaultSubtext: "Remediation verified on ground" },
];

export const ComplaintTracker = ({ initialTrackingId = "", onBackHome }) => {
  const [trackingCode, setTrackingCode] = useState(initialTrackingId || "");
  const [loading, setLoading] = useState(false);
  const [complaint, setComplaint] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

  const fetchComplaint = useCallback(async (codeToSearch) => {
    const queryCode = (codeToSearch || trackingCode).trim();
    if (!queryCode) {
      setErrorMsg("Please enter a valid tracking code (e.g., SG-1001).");
      return;
    }

    setLoading(true);
    setErrorMsg("");

    try {
      const res = await citizenAPI.trackComplaint(queryCode);
      setComplaint(res.data);
      setTrackingCode(queryCode);
    } catch (err) {
      console.error("Complaint tracking error:", err);
      setComplaint(null);
      setErrorMsg(
        err.response?.data?.detail ||
          `No grievance found with tracking code "${queryCode}". Please verify and try again.`
      );
    } finally {
      setLoading(false);
    }
  }, [trackingCode]);

  useEffect(() => {
    if (initialTrackingId) {
      fetchComplaint(initialTrackingId);
    }
  }, [initialTrackingId, fetchComplaint]);

  const getStageIndex = (status) => {
    switch (status?.toLowerCase()) {
      case "submitted":
        return 0;
      case "under_review":
        return 1;
      case "in_progress":
        return 2;
      case "resolved":
        return 3;
      default:
        return 0;
    }
  };

  const currentStageIndex = complaint ? getStageIndex(complaint.status) : 0;
  const progressLinePercent = `${(currentStageIndex / (STAGES.length - 1)) * 100}%`;

  const photoSrc = complaint?.photo_url
    ? complaint.photo_url.startsWith("http")
      ? complaint.photo_url
      : `${API_BASE_URL}${complaint.photo_url}`
    : null;

  const resolutionPhotoSrc = complaint?.resolution_photo_url
    ? complaint.resolution_photo_url.startsWith("http")
      ? complaint.resolution_photo_url
      : `${API_BASE_URL}${complaint.resolution_photo_url}`
    : null;

  return (
    <div className="w-full max-w-[1280px] mx-auto flex flex-col gap-lg pb-xl">
      {/* Sub-page context Back header */}
      <div className="flex items-center gap-sm">
        <button
          type="button"
          onClick={onBackHome}
          className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-surface-container-high transition-colors text-on-surface-variant focus:outline-none"
        >
          <span className="material-symbols-outlined">arrow_back</span>
        </button>
        <h1 className="font-headline-md text-headline-md font-bold text-gov-blue">
          Track Complaint
        </h1>
      </div>

      {/* Search Section */}
      <section className="flex flex-col gap-base bg-surface-container-lowest p-md rounded-xl border border-outline-variant shadow-sm">
        <h2 className="font-label-md text-label-md text-on-surface font-semibold">
          Enter Tracking Code
        </h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchComplaint();
          }}
          className="flex gap-sm w-full flex-col sm:flex-row"
        >
          <div className="relative flex-grow">
            <span className="material-symbols-outlined absolute left-sm top-1/2 -translate-y-1/2 text-on-surface-variant">
              search
            </span>
            <input
              type="text"
              required
              value={trackingCode}
              onChange={(e) => setTrackingCode(e.target.value)}
              placeholder="e.g., SG-1001 or SG-4821"
              className="w-full pl-10 pr-sm py-sm rounded-lg border border-outline-variant focus:border-secondary focus:ring-2 focus:ring-secondary-container bg-surface-container-lowest text-body-md font-body-md transition-all h-12 outline-none uppercase font-mono font-bold"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="bg-primary-container text-on-primary h-12 px-md rounded-lg font-label-md text-label-md hover:bg-gov-blue transition-colors flex items-center justify-center whitespace-nowrap shadow-sm hover:shadow-md font-bold disabled:opacity-60"
          >
            {loading ? (
              <span className="material-symbols-outlined animate-spin text-sm">
                progress_activity
              </span>
            ) : (
              "Track"
            )}
          </button>
        </form>

        {/* 1-Click Test Chips */}
        <div className="flex items-center gap-xs flex-wrap pt-xs border-t border-surface-container-high text-xs">
          <span className="font-label-sm text-label-sm text-on-surface-variant font-medium">
            Sample codes:
          </span>
          {["SG-1001", "SG-1002", "SG-1004", "SG-1005", "SG-1009", "SG-1017"].map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => fetchComplaint(code)}
              className="px-2 py-0.5 rounded bg-surface-container-low hover:bg-surface-container-high text-gov-blue font-mono font-bold transition-colors border border-outline-variant/30"
            >
              {code}
            </button>
          ))}
        </div>
      </section>

      {/* Error state */}
      {errorMsg && (
        <div className="p-md rounded-xl bg-error-container text-on-error-container text-body-md flex items-center gap-sm shadow-sm animate-fadeIn">
          <span className="material-symbols-outlined text-error text-2xl">error</span>
          <div>
            <span className="font-bold block">Grievance Not Found</span>
            <span>{errorMsg}</span>
          </div>
        </div>
      )}

      {/* Results grid: Tracking Timeline + Details Card */}
      {complaint && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-lg items-start animate-fadeIn">
          {/* Tracking Timeline */}
          <section className="bg-surface-container-lowest p-md rounded-xl border border-outline-variant shadow-sm flex flex-col gap-md">
            <div className="flex items-center justify-between pb-sm border-b border-surface-container-highest">
              <h2 className="font-headline-md text-headline-md text-on-surface font-bold">
                Status Tracker
              </h2>
              <span className="font-mono text-xs font-bold px-2 py-1 rounded bg-surface-container text-primary">
                {complaint.tracking_id}
              </span>
            </div>

            <div className="relative pl-sm py-sm">
              {/* Vertical Background Line */}
              <div className="absolute left-[27px] top-4 bottom-4 w-[2px] bg-surface-variant z-0"></div>
              {/* Vertical Progress Active Line */}
              <div
                className="absolute left-[27px] top-4 w-[2px] bg-success z-0 transition-all duration-500"
                style={{ height: progressLinePercent }}
              ></div>

              {/* Stages List */}
              {STAGES.map((stg, idx) => {
                const isPassed = idx < currentStageIndex;
                const isCurrent = idx === currentStageIndex;
                const isPending = idx > currentStageIndex;

                let stageTimestamp = null;
                if (stg.key === "submitted" && complaint.created_at) {
                  stageTimestamp = new Date(complaint.created_at).toLocaleString("en-IN", {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  });
                } else if (stg.key === "resolved" && complaint.resolved_at) {
                  stageTimestamp = new Date(complaint.resolved_at).toLocaleString("en-IN", {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  });
                }

                return (
                  <div
                    key={stg.key}
                    className={`flex gap-md mb-lg last:mb-0 relative z-10 items-start group ${
                      isPending ? "opacity-50" : ""
                    }`}
                  >
                    {isPassed ? (
                      <div className="w-8 h-8 rounded-full bg-success flex items-center justify-center shrink-0 shadow-sm border-2 border-surface-container-lowest">
                        <span className="material-symbols-outlined text-on-primary text-[16px] fill-1">
                          check
                        </span>
                      </div>
                    ) : isCurrent ? (
                      <div className="w-8 h-8 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0 shadow-sm border-2 border-secondary animate-pulse">
                        <span className="material-symbols-outlined text-[16px] fill-1">
                          {stg.key === "resolved" ? "check" : "pending"}
                        </span>
                      </div>
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-surface-variant flex items-center justify-center shrink-0 border-2 border-surface-container-lowest">
                        <span className="material-symbols-outlined text-outline text-[16px]">
                          done_all
                        </span>
                      </div>
                    )}

                    <div className="flex flex-col">
                      <span
                        className={`font-label-md text-label-md ${
                          isCurrent
                            ? "text-secondary font-bold"
                            : isPassed
                            ? "text-on-surface font-semibold"
                            : "text-outline"
                        }`}
                      >
                        {stg.label}
                      </span>
                      <span className="font-body-sm text-body-sm text-on-surface-variant">
                        {stageTimestamp
                          ? stageTimestamp
                          : isCurrent
                          ? `Current Status - ${stg.defaultSubtext}`
                          : isPassed
                          ? "Completed"
                          : "Pending"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Details Card */}
          <div className="flex flex-col gap-md">
            <section className="bg-surface-container-lowest rounded-xl border border-outline-variant shadow-sm overflow-hidden flex flex-col hover:shadow-md transition-shadow">
              {photoSrc ? (
                <div className="h-48 w-full relative bg-surface-container-high">
                  <img
                    className="w-full h-full object-cover"
                    src={photoSrc}
                    alt="Complaint Evidence"
                  />
                  <div className="absolute top-sm right-sm bg-surface-container-lowest/90 backdrop-blur-sm px-sm py-xs rounded-full border border-outline-variant/50">
                    <span className="font-label-sm text-label-sm text-on-surface flex items-center gap-xs font-medium">
                      <span className="material-symbols-outlined text-[14px]">
                        photo_camera
                      </span>
                      Photo Attached
                    </span>
                  </div>
                </div>
              ) : (
                <div className="h-28 w-full bg-surface-container flex items-center justify-center text-on-surface-variant">
                  <div className="flex items-center gap-xs font-label-sm text-label-sm">
                    <span className="material-symbols-outlined">description</span>
                    <span>No photo uploaded with report</span>
                  </div>
                </div>
              )}

              <div className="p-md flex flex-col gap-sm">
                <div className="flex justify-between items-start">
                  <div className="flex flex-col">
                    <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider font-semibold">
                      Category
                    </span>
                    <span className="font-label-md text-label-md text-on-surface font-bold capitalize">
                      {complaint.category} & Infrastructure
                    </span>
                  </div>
                  <div className="bg-surface-container px-sm py-xs rounded-full">
                    <span className="font-label-sm text-label-sm text-on-surface-variant font-medium">
                      {complaint.created_at
                        ? new Date(complaint.created_at).toLocaleDateString("en-IN", {
                            month: "short",
                            day: "numeric",
                          })
                        : "Recent"}
                    </span>
                  </div>
                </div>

                <div className="w-full h-px bg-surface-container-highest my-xs"></div>

                <div className="flex flex-col gap-xs">
                  <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider font-semibold">
                    Description
                  </span>
                  <p className="font-body-md text-body-md text-on-surface leading-relaxed">
                    {complaint.description}
                  </p>
                </div>

                {complaint.assigned_officer_name && (
                  <div className="pt-xs text-xs text-on-surface-variant flex items-center gap-xs">
                    <span className="material-symbols-outlined text-[16px] text-gov-blue">
                      badge
                    </span>
                    <span>Assigned: <strong>{complaint.assigned_officer_name}</strong></span>
                  </div>
                )}
              </div>
            </section>

            {/* Resolved Details Section Extension */}
            {complaint.status === "resolved" && (
              <section className="bg-surface-container-lowest rounded-xl border border-success/40 shadow-sm p-md flex flex-col gap-sm">
                <div className="flex items-center gap-xs text-success font-label-md text-label-md font-bold border-b border-surface-container-highest pb-xs">
                  <span className="material-symbols-outlined text-success">
                    verified
                  </span>
                  <span>Official Remediation Details</span>
                </div>

                <div className="flex flex-col gap-xs">
                  <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider font-semibold">
                    Officer Resolution Remarks
                  </span>
                  <p className="font-body-md text-body-md text-on-surface">
                    {complaint.resolution_remarks ||
                      "Remediation executed on-ground by municipal maintenance squad."}
                  </p>
                </div>

                {resolutionPhotoSrc && (
                  <div className="mt-xs">
                    <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider font-semibold block mb-xs">
                      Completion Photo Proof
                    </span>
                    <a href={resolutionPhotoSrc} target="_blank" rel="noreferrer">
                      <img
                        src={resolutionPhotoSrc}
                        alt="Resolution Verification Proof"
                        className="w-full max-h-48 object-cover rounded-lg border border-outline-variant hover:opacity-95 transition-opacity"
                      />
                    </a>
                  </div>
                )}
              </section>
            )}
          </div>
        </div>
      )}

      {/* Empty State */}
      {!complaint && !errorMsg && !loading && (
        <div className="py-xl px-md text-center bg-surface-container-lowest rounded-xl border border-dashed border-outline-variant">
          <span className="material-symbols-outlined text-5xl text-outline mb-sm">
            manage_search
          </span>
          <h3 className="font-headline-md text-headline-md text-primary font-bold">
            Enter a Grievance Tracking Code
          </h3>
          <p className="font-body-md text-body-md text-on-surface-variant max-w-md mx-auto mt-xs">
            Paste your <strong>SG-XXXX</strong> code above or click any of the sample codes to inspect real-time progress.
          </p>
        </div>
      )}

      {/* Footer Action */}
      <footer className="w-full bg-surface-container-lowest border-t border-surface-container-highest p-margin-mobile md:px-margin-desktop md:py-md sticky bottom-0 z-20 flex justify-end mt-lg">
        <button
          type="button"
          onClick={onBackHome}
          className="w-full md:w-auto bg-primary-container text-on-primary h-12 px-xl rounded-lg font-label-md text-label-md hover:bg-gov-blue transition-colors shadow-sm hover:shadow-md flex items-center justify-center font-bold"
        >
          Done
        </button>
      </footer>
    </div>
  );
};

export default ComplaintTracker;

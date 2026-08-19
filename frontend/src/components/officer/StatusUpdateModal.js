import React, { useState } from "react";
import { officerAPI } from "../../api/client";
import { STATUS_STAGES, getStatusConfig } from "../common/statusConfig";

const API_BASE_URL = process.env.REACT_APP_API_URL || "http://127.0.0.1:8000";

const STAGE_ORDER = {
  submitted: 0,
  under_review: 1,
  in_progress: 2,
  resolved: 3,
};

export const StatusUpdateModal = ({ complaint, onClose, onSuccess }) => {
  const currentStageIndex = STAGE_ORDER[complaint?.status?.toLowerCase()] ?? 0;

  // Selected status can only be current or forward
  const [selectedStatus, setSelectedStatus] = useState(complaint?.status || "under_review");
  const [remarks, setRemarks] = useState(complaint?.resolution_remarks || "");
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [showFullDesc, setShowFullDesc] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  if (!complaint) return null;

  const isResolvedSelected = selectedStatus === "resolved";

  const handlePhotoSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg("Evidence photo size must be ≤ 5MB.");
      return;
    }
    setErrorMsg("");
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (isResolvedSelected) {
      if (!remarks.trim()) {
        setErrorMsg("Resolution remarks are required when marking grievance as Resolved.");
        return;
      }
      if (!photoFile && !complaint.resolution_photo_url) {
        setErrorMsg("Verification photo evidence is required to confirm physical on-ground resolution.");
        return;
      }
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("status", selectedStatus);
      if (remarks.trim()) {
        formData.append("resolution_remarks", remarks.trim());
      }
      if (photoFile) {
        formData.append("resolution_photo", photoFile);
      }

      const res = await officerAPI.updateComplaintStatus(complaint.id, formData);
      if (onSuccess) onSuccess(res.data);
      onClose();
    } catch (err) {
      console.error("Status update error:", err);
      setErrorMsg(err.response?.data?.detail || "Failed to update status. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const citizenPhoto = complaint.photo_url
    ? complaint.photo_url.startsWith("http")
      ? complaint.photo_url
      : `${API_BASE_URL}${complaint.photo_url}`
    : null;

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-ink-dark/40 backdrop-blur-sm transition-opacity duration-300"
        onClick={onClose}
      />

      {/* Dialog / Bottom Sheet Shell */}
      <div
        className="relative w-full max-h-[90vh] bg-surface-container-lowest rounded-t-[16px] md:rounded-xl shadow-[0_-4px_20px_rgba(11,36,71,0.15)] flex flex-col md:max-w-xl md:mx-auto overflow-hidden animate-fadeIn z-50"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Drag Handle */}
        <div className="w-full flex justify-center pt-3 pb-1 md:hidden">
          <div className="w-12 h-1.5 bg-surface-variant rounded-full" />
        </div>

        {/* Header */}
        <div className="px-gutter pt-3 pb-3 flex justify-between items-center border-b border-border-light">
          <div className="flex flex-col">
            <span className="font-mono text-xs font-bold text-secondary">
              {complaint.tracking_id || `ID #${complaint.id}`}
            </span>
            <h2 className="font-headline-md text-headline-md text-primary font-bold line-clamp-1">
              Update Status: {complaint.category || "Grievance"}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="text-on-surface-variant hover:text-primary transition-colors p-1.5 rounded-full hover:bg-surface-container-low"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="p-gutter overflow-y-auto flex-1 space-y-6">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-error-container text-critical text-body-sm font-body-sm flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px]">error</span>
              <span>{errorMsg}</span>
            </div>
          )}

          {/* 1. Read-Only Summary Block */}
          <div className="bg-surface-container-low rounded-xl p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary text-[20px]">
                  {getStatusConfig(complaint.status).icon}
                </span>
                <span className="font-label-md text-label-md text-primary font-bold capitalize">
                  {complaint.category} Issue
                </span>
              </div>
              <span className="font-label-sm text-label-sm text-on-surface-variant">
                {complaint.created_at
                  ? new Date(complaint.created_at).toLocaleDateString("en-IN", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })
                  : "Submitted"}
              </span>
            </div>

            <div className="text-body-sm text-on-surface">
              <p className={showFullDesc ? "" : "line-clamp-2"}>{complaint.description}</p>
              {complaint.description && complaint.description.length > 90 && (
                <button
                  type="button"
                  onClick={() => setShowFullDesc(!showFullDesc)}
                  className="text-secondary font-label-sm text-xs mt-1 hover:underline focus:outline-none"
                >
                  {showFullDesc ? "Show less" : "Show full report..."}
                </button>
              )}
            </div>

            {citizenPhoto && (
              <div className="flex items-center gap-3 mt-1 pt-2 border-t border-border-light">
                <img
                  src={citizenPhoto}
                  alt="Citizen report proof"
                  className="w-14 h-14 rounded-lg object-cover border border-border-light shrink-0"
                />
                <div className="flex flex-col">
                  <span className="font-label-sm text-label-sm font-semibold text-primary">
                    Citizen Photo Attached
                  </span>
                  <span className="font-label-sm text-[11px] text-on-surface-variant">
                    {complaint.latitude && complaint.longitude
                      ? `📍 GPS: ${complaint.latitude}, ${complaint.longitude}`
                      : "📍 Municipal Ward Location"}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* 2. Status Stepper / Selector */}
          <div className="space-y-2">
            <label className="font-label-md text-label-md text-on-surface font-semibold block">
              Progress Stage
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {STATUS_STAGES.map((stg, idx) => {
                const isPassed = idx < currentStageIndex;
                const isCurrentInitial = idx === currentStageIndex;
                const isSelected = selectedStatus === stg.key;
                const isDisabled = isPassed; // Forward-only progression

                return (
                  <button
                    key={stg.key}
                    type="button"
                    disabled={isDisabled}
                    onClick={() => {
                      if (!isDisabled) setSelectedStatus(stg.key);
                    }}
                    className={`flex flex-col items-center justify-center p-2.5 rounded-lg border transition-all text-center ${
                      isSelected
                        ? "border-secondary bg-secondary-container/30 text-on-secondary-container ring-2 ring-secondary font-bold shadow-xs"
                        : isDisabled
                        ? "border-border-light bg-surface-container opacity-40 cursor-not-allowed text-on-surface-variant"
                        : "border-border-light bg-surface-container-lowest hover:border-secondary text-on-surface"
                    }`}
                  >
                    <span className="material-symbols-outlined text-[18px] mb-1">
                      {isPassed ? "check_circle" : stg.icon}
                    </span>
                    <span className="font-label-sm text-[12px] whitespace-nowrap">
                      {stg.label}
                    </span>
                    {isCurrentInitial && (
                      <span className="text-[9px] font-mono uppercase text-secondary font-bold mt-0.5">
                        Current
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Resolution Remarks (Required if Resolved) */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <label
                htmlFor="resolution_notes"
                className="font-label-md text-label-md text-on-surface font-semibold"
              >
                Officer Remediation Notes{" "}
                {isResolvedSelected && <span className="text-critical">*</span>}
              </label>
              <span className="font-label-sm text-[11px] text-on-surface-variant">
                {isResolvedSelected ? "Mandatory for closure" : "Optional field notes"}
              </span>
            </div>
            <textarea
              id="resolution_notes"
              rows={3}
              required={isResolvedSelected}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder={
                isResolvedSelected
                  ? "Detail work completed on-ground (e.g. pothole asphalt filled, pipeline leak clamped, test pressure verified)..."
                  : "Add internal progress notes or dispatch details..."
              }
              className="block w-full rounded-[12px] border-border-light bg-surface-container-lowest text-on-surface font-body-md text-body-md focus:ring-2 focus:ring-[#19A7CE] focus:border-[#19A7CE] transition-all resize-none py-3 px-3"
            />
          </div>

          {/* 4. Resolution Photo Evidence (Required if Resolved) */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <label className="font-label-md text-label-md text-on-surface font-semibold">
                Resolution Completion Proof{" "}
                {isResolvedSelected && <span className="text-critical">*</span>}
              </label>
              <span className="font-label-sm text-[11px] text-on-surface-variant">
                JPG, PNG ≤ 5MB
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {photoPreview ? (
                <div className="aspect-square rounded-lg border border-border-light overflow-hidden relative group">
                  <img
                    src={photoPreview}
                    alt="Resolution evidence proof"
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setPhotoFile(null);
                      setPhotoPreview(null);
                    }}
                    className="absolute top-1 right-1 bg-surface-container-lowest/90 text-on-surface rounded-full p-1 shadow-sm hover:bg-error-container hover:text-critical transition-colors"
                  >
                    <span className="material-symbols-outlined text-[16px]">close</span>
                  </button>
                </div>
              ) : null}

              <label className="aspect-square rounded-lg border-2 border-dashed border-border-light flex flex-col items-center justify-center text-on-surface-variant hover:bg-surface-container-low hover:border-[#19A7CE] hover:text-[#19A7CE] transition-all cursor-pointer group">
                <span className="material-symbols-outlined mb-1 group-hover:scale-110 transition-transform">
                  add_a_photo
                </span>
                <span className="font-label-sm text-[10px] text-center font-medium">
                  {photoPreview ? "Change Photo" : "Add Photo Proof"}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhotoSelect}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {/* 5. Sticky Footer Action Button */}
          <div className="pt-2 border-t border-border-light">
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#19A7CE] hover:bg-[#1489AA] text-white font-label-md text-label-md font-semibold py-3 px-4 rounded-[12px] transition-all flex justify-center items-center gap-2 active:scale-[0.98] shadow-sm disabled:opacity-60"
            >
              {loading ? (
                <>
                  <span className="material-symbols-outlined animate-spin text-[18px]">
                    progress_activity
                  </span>
                  <span>Saving Updates...</span>
                </>
              ) : isResolvedSelected ? (
                <>
                  <span
                    className="material-symbols-outlined text-[18px]"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    check_circle
                  </span>
                  <span>Mark Resolved</span>
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[18px]">update</span>
                  <span>Update Status</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default StatusUpdateModal;

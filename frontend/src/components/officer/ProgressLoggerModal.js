import React, { useState, useEffect } from "react";
import { officerAPI, citizenAPI } from "../../api/client";

export const ProgressLoggerModal = ({
  isOpen,
  onClose,
  onProgressLogged,
  preselectedProjectId = null,
}) => {
  const [projects, setProjects] = useState([]);
  const [projectId, setProjectId] = useState(preselectedProjectId || "");
  const [progressPercent, setProgressPercent] = useState(50);
  const [fundUtilized, setFundUtilized] = useState("");
  const [statusUpdate, setStatusUpdate] = useState("ongoing");
  const [note, setNote] = useState("");
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (isOpen) {
      citizenAPI
        .getProjects()
        .then((res) => {
          const projectList = res.data || [];
          setProjects(projectList);
          const targetId = preselectedProjectId || projectId;
          const initial = targetId
            ? projectList.find((p) => p.id === parseInt(targetId))
            : projectList[0];
          if (initial) {
            setProjectId(initial.id);
            setProgressPercent(initial.progress_percent || 0);
            setFundUtilized(initial.budget_utilized || 0);
            setStatusUpdate(initial.status || "ongoing");
          }
        })
        .catch((err) => console.error("Error loading projects for logger:", err));
    }
  }, [isOpen, preselectedProjectId, projectId]);

  if (!isOpen) return null;

  const handleProjectSelect = (pId) => {
    setProjectId(pId);
    const sel = projects.find((p) => p.id === parseInt(pId));
    if (sel) {
      setProgressPercent(sel.progress_percent || 0);
      setFundUtilized(sel.budget_utilized || 0);
      setStatusUpdate(sel.status || "ongoing");
    }
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setErrorMsg("Photo evidence must be ≤ 5MB.");
        return;
      }
      setErrorMsg("");
      setPhotoFile(file);
      setPhotoPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!projectId) {
      setErrorMsg("Please select a valid project.");
      return;
    }

    setSubmitting(true);
    setErrorMsg("");

    try {
      const formData = new FormData();
      formData.append("progress_percent", progressPercent);
      formData.append("fund_utilized_at_log", fundUtilized);
      if (statusUpdate) formData.append("status_update", statusUpdate);
      if (note) formData.append("note", note);
      if (photoFile) formData.append("photo", photoFile);

      await officerAPI.logProgress(projectId, formData);
      if (onProgressLogged) onProgressLogged();
      onClose();
    } catch (err) {
      console.error(err);
      setErrorMsg(err.response?.data?.detail || "Failed to log progress entry.");
    } finally {
      setSubmitting(false);
    }
  };

  const currentProject = projects.find((p) => p.id === parseInt(projectId));

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center">
      {/* Overlay */}
      <div
        className="fixed inset-0 bg-ink-dark/40 backdrop-blur-sm transition-opacity duration-300"
        onClick={onClose}
      />

      {/* Bottom Sheet / Modal Shell */}
      <div
        className="relative w-full max-h-[90vh] bg-surface-container-lowest rounded-t-[16px] md:rounded-xl shadow-[0_-4px_20px_rgba(11,36,71,0.15)] flex flex-col md:max-w-md md:mx-auto overflow-hidden animate-fadeIn z-50"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag Handle (Mobile Only) */}
        <div className="w-full flex justify-center pt-3 pb-1 md:hidden">
          <div className="w-12 h-1.5 bg-surface-variant rounded-full" />
        </div>

        {/* Header */}
        <div className="px-gutter pt-4 pb-2 flex justify-between items-center border-b border-border-light">
          <h2 className="font-headline-md text-headline-md text-primary font-bold line-clamp-1">
            Progress Update: {currentProject?.title || "Civic Project"}
          </h2>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="text-on-surface-variant hover:text-primary transition-colors p-1 rounded-full hover:bg-surface-container-low"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Form Content */}
        <form onSubmit={handleSubmit} className="p-gutter overflow-y-auto flex-1 space-y-6">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-error-container text-critical text-body-sm flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px]">error</span>
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Project Selector */}
          <div className="space-y-2">
            <label className="font-label-md text-label-md text-on-surface font-semibold block">
              Scheme / Project
            </label>
            <select
              value={projectId}
              onChange={(e) => handleProjectSelect(e.target.value)}
              className="block w-full rounded-[12px] border-border-light bg-surface-container-lowest text-on-surface font-body-md text-body-md focus:ring-2 focus:ring-[#19A7CE] focus:border-[#19A7CE] py-3 px-3"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  PRJ-{p.id.toString().padStart(3, "0")}: {p.title}
                </option>
              ))}
            </select>
          </div>

          {/* Progress Slider */}
          <div className="space-y-2">
            <div className="flex justify-between items-end">
              <label
                className="font-label-md text-label-md text-on-surface font-semibold"
                htmlFor="progress-slider"
              >
                Project Completion
              </label>
              <span className="font-headline-md text-headline-md text-secondary font-bold">
                {progressPercent}%
              </span>
            </div>
            <div className="relative pt-2">
              <input
                id="progress-slider"
                type="range"
                min="0"
                max="100"
                value={progressPercent}
                onChange={(e) => setProgressPercent(Number(e.target.value))}
                className="w-full appearance-none bg-transparent cursor-pointer"
              />
              <div
                className="absolute top-[18px] left-0 h-1 bg-[#19A7CE] rounded-l-full pointer-events-none"
                style={{ width: `${progressPercent}%`, zIndex: -1 }}
              />
            </div>
          </div>

          {/* Fund Utilized */}
          <div className="space-y-2">
            <label
              className="font-label-md text-label-md text-on-surface font-semibold block"
              htmlFor="funds"
            >
              Fund Utilized (₹)
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <span className="text-on-surface-variant font-body-md">₹</span>
              </div>
              <input
                id="funds"
                type="number"
                min="0"
                step="any"
                required
                value={fundUtilized}
                onChange={(e) => setFundUtilized(e.target.value)}
                placeholder="0.00"
                className="pl-8 block w-full rounded-[12px] border-border-light bg-surface-container-lowest text-on-surface font-body-md text-body-md focus:ring-2 focus:ring-[#19A7CE] focus:border-[#19A7CE] transition-all py-3 px-3"
              />
            </div>
          </div>

          {/* Inspection Notes */}
          <div className="space-y-2">
            <label
              className="font-label-md text-label-md text-on-surface font-semibold block"
              htmlFor="notes"
            >
              Inspection Notes
            </label>
            <textarea
              id="notes"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Enter details regarding ground conditions, materials used, or issues encountered..."
              className="block w-full rounded-[12px] border-border-light bg-surface-container-lowest text-on-surface font-body-md text-body-md focus:ring-2 focus:ring-[#19A7CE] focus:border-[#19A7CE] transition-all resize-none py-3 px-3"
            />
          </div>

          {/* Photo Upload */}
          <div className="space-y-2">
            <label className="font-label-md text-label-md text-on-surface font-semibold block">
              Evidence for Ground Inspection
            </label>
            <div className="grid grid-cols-3 gap-3">
              {photoPreview && (
                <div className="aspect-square rounded-lg border border-border-light overflow-hidden relative group">
                  <img
                    src={photoPreview}
                    alt="Site upload preview"
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setPhotoFile(null);
                      setPhotoPreview(null);
                    }}
                    className="absolute top-1 right-1 bg-surface-container-lowest/80 text-on-surface rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-error-container hover:text-critical"
                  >
                    <span className="material-symbols-outlined text-[16px]">close</span>
                  </button>
                </div>
              )}

              <label className="aspect-square rounded-lg border-2 border-dashed border-border-light flex flex-col items-center justify-center text-on-surface-variant hover:bg-surface-container-low hover:border-[#19A7CE] hover:text-[#19A7CE] transition-all cursor-pointer group">
                <span className="material-symbols-outlined mb-1 group-hover:scale-110 transition-transform">
                  add_a_photo
                </span>
                <span className="font-label-sm text-[10px] text-center font-medium">
                  {photoPreview ? "Change Photo" : "Add Photo"}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {/* Footer Action */}
          <div className="pt-2 border-t border-border-light">
            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-[#19A7CE] hover:bg-[#1489AA] text-white font-label-md text-label-md font-semibold py-3 px-4 rounded-[12px] transition-colors flex justify-center items-center gap-2 active:scale-[0.98] disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <span className="material-symbols-outlined animate-spin text-[18px]">
                    progress_activity
                  </span>
                  <span>Saving Progress Log...</span>
                </>
              ) : (
                <>
                  <span
                    className="material-symbols-outlined text-[18px]"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    save
                  </span>
                  <span>Save Progress Log</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProgressLoggerModal;

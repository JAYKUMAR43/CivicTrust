import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { OfficerStatsHeader } from "../components/officer/OfficerStatsHeader";
import { ComplaintQueue } from "../components/officer/ComplaintQueue";
import { ProgressLoggerModal } from "../components/officer/ProgressLoggerModal";
import { Modal } from "../components/common/Modal";
import { officerAPI } from "../api/client";
import {
  HardHat,
  PlusCircle,
  TrendingUp,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from "lucide-react";

export const OfficerView = () => {
  const { user } = useAuth();
  const [refreshKey, setRefreshKey] = useState(0);
  const [progressLoggerOpen, setProgressLoggerOpen] = useState(false);
  const [createProjectOpen, setCreateProjectOpen] = useState(false);

  // New Project Form State
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [ward, setWard] = useState(user?.ward || "Ward 1");
  const [budget, setBudget] = useState("");
  const [contractor, setContractor] = useState("");
  const [submittingProject, setSubmittingProject] = useState(false);
  const [projectError, setProjectError] = useState("");

  const handleRefresh = () => {
    setRefreshKey((prev) => prev + 1);
  };

  const handleCreateProject = async (e) => {
    e.preventDefault();
    if (!title.trim() || !budget) {
      setProjectError("Please provide project title and budget.");
      return;
    }

    setSubmittingProject(true);
    setProjectError("");
    try {
      await officerAPI.createProject({
        title,
        description,
        district_id: user?.district_id || 1,
        ward,
        budget_allocated: parseFloat(budget),
        contractor_name: contractor || "Municipal Works Dept",
      });
      setCreateProjectOpen(false);
      setTitle("");
      setDescription("");
      setBudget("");
      setContractor("");
      handleRefresh();
    } catch (err) {
      console.error(err);
      setProjectError(err.response?.data?.detail || "Failed to create project scheme.");
    } finally {
      setSubmittingProject(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Officer Welcome Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-gov-navy via-slate-900 to-gov-navy-light text-white p-6 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded bg-teal-400/20 text-teal-300 border border-teal-400/30 flex items-center gap-1">
              <HardHat className="w-3.5 h-3.5" /> Field Authority Panel
            </span>
            <span className="text-xs text-slate-300">
              {user?.district_name ? `📍 ${user.district_name}` : "Jurisdiction"}
              {user?.ward ? ` • ${user.ward}` : ""}
            </span>
          </div>
          <h2 className="text-2xl font-black font-heading tracking-tight">
            Officer Dashboard: {user?.name}
          </h2>
          <p className="text-xs text-slate-300 max-w-xl mt-1 leading-relaxed">
            Review incoming ward tickets, update civil remediation milestones, and log transparent fund utilization with inspection photographs.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setProgressLoggerOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs bg-gov-teal hover:bg-teal-400 text-gov-navy transition-all shadow-glow-teal"
          >
            <TrendingUp className="w-4 h-4" /> Log Project Progress
          </button>

          <button
            onClick={() => setCreateProjectOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 transition-all"
          >
            <PlusCircle className="w-4 h-4 text-emerald-400" /> New Scheme
          </button>
        </div>
      </div>

      {/* KPI Stats */}
      <OfficerStatsHeader refreshKey={refreshKey} />

      {/* Grievance Queue */}
      <ComplaintQueue onStatusChanged={handleRefresh} />

      {/* Progress Logger Modal */}
      <ProgressLoggerModal
        isOpen={progressLoggerOpen}
        onClose={() => setProgressLoggerOpen(false)}
        onProgressLogged={handleRefresh}
      />

      {/* New Scheme Creation Modal */}
      <Modal
        isOpen={createProjectOpen}
        onClose={() => setCreateProjectOpen(false)}
        title="Register New Civic Development Scheme"
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleCreateProject} className="space-y-4">
          {projectError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{projectError}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Scheme Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Sector 4 Stormwater Culvert Construction"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-800"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Ward / Zone
              </label>
              <input
                type="text"
                value={ward}
                onChange={(e) => setWard(e.target.value)}
                placeholder="Ward 4"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Allocated Budget (₹) *
              </label>
              <input
                type="number"
                required
                min="1000"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                placeholder="e.g. 5000000"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-800"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Assigned Contractor / Agency
            </label>
            <input
              type="text"
              value={contractor}
              onChange={(e) => setContractor(e.target.value)}
              placeholder="e.g. Apex Infra Construction Ltd"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-800"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Project Description
            </label>
            <textarea
              rows="2"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Scope of work, key deliverables, and target completion timeline..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-800"
            ></textarea>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setCreateProjectOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submittingProject}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs bg-gov-navy hover:bg-gov-navy-light text-white shadow-md transition-all disabled:opacity-50"
            >
              {submittingProject ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Saving...
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 text-gov-teal" /> Register Scheme
                </>
              )}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default OfficerView;

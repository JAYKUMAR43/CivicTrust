import React, { useState, useEffect } from "react";
import { Modal } from "../common/Modal";
import { citizenAPI } from "../../api/client";
import { Calendar, Activity, Camera, User } from "lucide-react";

const API_BASE_URL = process.env.REACT_APP_API_URL || "http://127.0.0.1:8000";

export const FundLogModal = ({ project, isOpen, onClose }) => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (project?.id && isOpen) {
      setLoading(true);
      citizenAPI
        .getFundLog(project.id)
        .then((res) => setLogs(res.data))
        .catch((err) => console.error("Error loading fund log:", err))
        .finally(() => setLoading(false));
    }
  }, [project, isOpen]);

  if (!project) return null;

  const fundPercent =
    project.budget_allocated > 0
      ? Math.round((project.budget_utilized / project.budget_allocated) * 100)
      : 0;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Public Fund & Audit Trail: ${project.title}`}
      maxWidth="max-w-3xl"
    >
      <div className="space-y-6">
        {/* Project Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200/80">
          <div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Total Budget
            </div>
            <div className="text-lg font-bold text-slate-900 mt-0.5">
              ₹{project.budget_allocated?.toLocaleString("en-IN")}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">Allocated Scheme Fund</div>
          </div>

          <div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Disbursed / Utilized
            </div>
            <div className="text-lg font-bold text-gov-teal mt-0.5">
              ₹{project.budget_utilized?.toLocaleString("en-IN")}
            </div>
            <div className="text-xs font-medium text-slate-600 mt-0.5">
              {fundPercent}% of Total Budget
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Physical Progress
            </div>
            <div className="text-lg font-bold text-emerald-600 mt-0.5">
              {project.progress_percent}%
            </div>
            <div className="text-xs text-slate-500 mt-0.5">Verified on Ground</div>
          </div>
        </div>

        {/* Financial Divergence Alert if applicable */}
        {fundPercent > 85 && project.progress_percent < 50 && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-start gap-2.5">
            <span className="font-bold text-red-600 uppercase tracking-wider">⚠️ System Audit Warning:</span>
            <span>
              Fund utilization ({fundPercent}%) significantly exceeds physical progress ({project.progress_percent}%). This case is under active oversight.
            </span>
          </div>
        )}

        {/* Timeline of Logs */}
        <div>
          <h4 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-4 flex items-center gap-2">
            <Activity className="w-4 h-4 text-gov-teal" />
            Inspection & Fund Milestone Entries ({logs.length})
          </h4>

          {loading ? (
            <div className="py-8 text-center text-slate-400 text-sm">
              Loading verified fund logs...
            </div>
          ) : logs.length === 0 ? (
            <div className="py-8 text-center text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              No progress logs recorded yet for this project.
            </div>
          ) : (
            <div className="space-y-4 relative before:absolute before:inset-0 before:left-3.5 before:w-0.5 before:bg-slate-200">
              {logs.map((log, idx) => (
                <div key={log.id} className="relative flex items-start gap-4 pl-8">
                  {/* Timeline dot */}
                  <div className="absolute left-2 top-1.5 w-3.5 h-3.5 rounded-full bg-gov-teal border-2 border-white shadow-sm" />

                  {/* Card */}
                  <div className="flex-1 p-4 rounded-xl bg-white border border-slate-200 shadow-sm hover:border-gov-teal/40 transition-colors">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5 mb-2.5">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                          {log.progress_percent}% Progress
                        </span>
                        <span className="text-xs font-semibold text-slate-700">
                          ₹{log.fund_utilized_at_log?.toLocaleString("en-IN")} Disbursed
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5" />
                        {new Date(log.created_at).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </div>
                    </div>

                    {log.note && (
                      <p className="text-sm text-slate-600 leading-relaxed mb-3">
                        {log.note}
                      </p>
                    )}

                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="flex items-center gap-1">
                        <User className="w-3.5 h-3.5 text-slate-400" />
                        Logged by: <strong className="text-slate-700">{log.officer_name}</strong>
                      </span>

                      {log.photo_url && (
                        <a
                          href={`${API_BASE_URL}${log.photo_url}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-gov-teal hover:underline font-semibold"
                        >
                          <Camera className="w-3.5 h-3.5" /> View Photo Evidence
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};

export default FundLogModal;

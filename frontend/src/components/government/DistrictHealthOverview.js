import React, { useState, useEffect } from "react";
import { adminAPI } from "../../api/client";
import { Sparkles, RefreshCw, Loader2 } from "lucide-react";

export const DistrictHealthOverview = ({ onSelectDistrict }) => {
  const [districts, setDistricts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedBriefingDistrict, setSelectedBriefingDistrict] = useState(null);
  const [briefingText, setBriefingText] = useState("");
  const [loadingBriefing, setLoadingBriefing] = useState(false);

  useEffect(() => {
    adminAPI
      .getDistrictsOverview()
      .then((res) => {
        setDistricts(res.data);
        if (res.data.length > 0) {
          const first = res.data[0];
          setSelectedBriefingDistrict(first.district_id);
          setBriefingText(first.ai_insight || "");
        }
      })
      .catch((err) => console.error("Error loading district health overview:", err))
      .finally(() => setLoading(false));
  }, []);

  const handleFetchBriefing = (distId, force = false) => {
    setSelectedBriefingDistrict(distId);
    setLoadingBriefing(true);
    adminAPI
      .getDistrictInsight(distId, force)
      .then((res) => {
        setBriefingText(res.data.summary_text);
      })
      .catch((err) => console.error("Error fetching AI briefing:", err))
      .finally(() => setLoadingBriefing(false));
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 animate-pulse">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-56 bg-white rounded-3xl border border-slate-200" />
        ))}
      </div>
    );
  }

  const getScoreColor = (score) => {
    if (score >= 80) return "text-emerald-600 bg-emerald-50 border-emerald-200";
    if (score >= 60) return "text-amber-600 bg-amber-50 border-amber-200";
    return "text-red-600 bg-red-50 border-red-200";
  };

  const getMeterColor = (score) => {
    if (score >= 80) return "bg-emerald-500";
    if (score >= 60) return "bg-amber-500";
    return "bg-red-500";
  };

  const activeDistrictObj = districts.find((d) => d.district_id === selectedBriefingDistrict);

  return (
    <div className="space-y-6">
      {/* AI Executive Intelligence Briefing Card */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-slate-900 via-gov-navy to-slate-900 text-white border border-teal-500/30 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-teal-400/20 border border-teal-400/30 flex items-center justify-center text-teal-300 shadow">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-black font-heading uppercase tracking-wider text-teal-300">
                  AI Executive Intelligence Briefing
                </h4>
                <span className="text-[10px] px-2 py-0.2 rounded-full bg-teal-500/20 text-teal-200 border border-teal-400/30 font-bold">
                  Gemini Pro Analysis
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Automated weekly narrative synthesized from budget velocity, resolution times & active flags.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* District selector for briefing */}
            <select
              value={selectedBriefingDistrict || ""}
              onChange={(e) => handleFetchBriefing(parseInt(e.target.value), false)}
              className="px-3 py-1.5 rounded-xl bg-slate-800 border border-slate-700 text-xs text-slate-200 font-bold outline-none"
            >
              {districts.map((d) => (
                <option key={d.district_id} value={d.district_id}>
                  {d.name} District
                </option>
              ))}
            </select>

            <button
              onClick={() => handleFetchBriefing(selectedBriefingDistrict, true)}
              disabled={loadingBriefing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-500/20 hover:bg-teal-500/30 text-teal-300 border border-teal-500/40 text-xs font-bold transition-all disabled:opacity-50"
              title="Regenerate with fresh data"
            >
              {loadingBriefing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">Refresh Briefing</span>
            </button>
          </div>
        </div>

        {/* Narrative Text */}
        <div className="text-xs text-slate-200 leading-relaxed bg-slate-950/60 p-4 rounded-2xl border border-slate-800/80 font-normal">
          {loadingBriefing ? (
            <div className="py-4 text-center text-teal-300 flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-gov-teal" />
              <span>Synthesizing intelligence briefing for {activeDistrictObj?.name || "District"}...</span>
            </div>
          ) : (
            <p className="whitespace-pre-line">{briefingText || "No briefing generated yet. Click refresh to synthesize."}</p>
          )}
        </div>
      </div>

      {/* District Health Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-slate-900 font-heading">
            State-Wide District Health Scoring & Compliance
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Formula: <code className="bg-slate-100 px-1.5 py-0.5 rounded text-[11px] font-mono text-slate-700">100 - (HighSeverityFlags × 15) - (AvgBacklogDays × 0.5)</code>
          </p>
        </div>
      </div>

      {/* District Health Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {districts.map((d) => {
          const utilRatio =
            d.total_budget_allocated > 0
              ? Math.round((d.total_budget_utilized / d.total_budget_allocated) * 100)
              : 0;

          return (
            <div
              key={d.district_id}
              onClick={() => onSelectDistrict && onSelectDistrict(d.district_id)}
              className="bg-white rounded-3xl border border-slate-200/80 shadow-soft hover:shadow-card-hover p-6 space-y-4 cursor-pointer transition-all group"
            >
              {/* Top Header */}
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="font-extrabold text-slate-900 font-heading text-lg group-hover:text-gov-teal transition-colors">
                    📍 {d.name}
                  </h4>
                  <span className="text-xs font-semibold text-slate-400">{d.state}</span>
                </div>

                {/* Score Pill */}
                <div
                  className={`px-3 py-1.5 rounded-2xl border text-center font-heading ${getScoreColor(
                    d.health_score
                  )}`}
                >
                  <div className="text-xl font-black leading-none">{d.health_score}</div>
                  <div className="text-[9px] font-bold uppercase tracking-wider mt-0.5">Health Score</div>
                </div>
              </div>

              {/* Progress Meter */}
              <div className="space-y-1">
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${getMeterColor(d.health_score)} transition-all duration-500`}
                    style={{ width: `${Math.min(100, Math.max(0, d.health_score))}%` }}
                  />
                </div>
              </div>

              {/* Metrics Grid */}
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-xs">
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                  <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">
                    High Risk Flags
                  </span>
                  <div
                    className={`font-bold mt-0.5 ${
                      d.open_high_severity_flags > 0 ? "text-red-600 font-extrabold" : "text-slate-700"
                    }`}
                  >
                    {d.open_high_severity_flags} active flags
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                  <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">
                    Avg Backlog Age
                  </span>
                  <div className="font-bold text-slate-700 mt-0.5">
                    {d.avg_complaint_backlog_days} days
                  </div>
                </div>
              </div>

              {/* Budget & Complaint Stats */}
              <div className="pt-2 border-t border-slate-100 space-y-1.5 text-[11px] text-slate-500 font-medium">
                <div className="flex justify-between">
                  <span>Development Schemes:</span>
                  <strong className="text-slate-800">{d.total_projects} Projects</strong>
                </div>
                <div className="flex justify-between">
                  <span>Fund Disbursed ({utilRatio}%):</span>
                  <strong className="text-slate-800">
                    ₹{(d.total_budget_utilized / 10000000).toFixed(2)} Cr / ₹{(d.total_budget_allocated / 10000000).toFixed(2)} Cr
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span>Grievances Resolution:</span>
                  <strong className="text-emerald-600">
                    {d.resolved_complaints} of {d.total_complaints} resolved
                  </strong>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default DistrictHealthOverview;

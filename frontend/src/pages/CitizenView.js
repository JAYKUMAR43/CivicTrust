import React, { useState } from "react";
import { CivicHeader } from "../components/citizen/common/CivicHeader";
import { ProjectDirectory } from "../components/citizen/ProjectDirectory";
import { ProjectDetail } from "../components/citizen/ProjectDetail";
import { ComplaintForm } from "../components/citizen/ComplaintForm";
import { ComplaintTracker } from "../components/citizen/ComplaintTracker";

export const CitizenView = ({ onOpenLogin, onBackToLanding }) => {
  const [activeTab, setActiveTab] = useState("explore"); // "explore" | "detail" | "report" | "status"
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [selectedDistrictId, setSelectedDistrictId] = useState("");
  const [trackComplaintCode, setTrackComplaintCode] = useState("");

  const handleSelectProject = (project) => {
    setSelectedProjectId(project.id);
    setActiveTab("detail");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleReportWithProject = (projectId) => {
    setSelectedProjectId(projectId);
    setActiveTab("report");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleTrackFromReport = (trackingId) => {
    setTrackComplaintCode(trackingId);
    setActiveTab("status");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-background text-on-background flex flex-col antialiased">
      {/* Top App Bar with Branding & District Selection */}
      <CivicHeader
        activeTab={activeTab === "detail" ? "explore" : activeTab}
        onTabChange={(tab) => {
          if (tab === "explore") setSelectedProjectId(null);
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        selectedDistrictId={selectedDistrictId}
        onDistrictChange={setSelectedDistrictId}
        onOpenLogin={onOpenLogin}
        onBackToLanding={onBackToLanding}
      />

      {/* Main Canvas Area */}
      <main className="flex-grow w-full max-w-7xl mx-auto px-margin-mobile md:px-margin-desktop py-md md:py-lg pb-32">
        {activeTab === "explore" && (
          <ProjectDirectory
            selectedDistrictId={selectedDistrictId}
            onDistrictChange={setSelectedDistrictId}
            onSelectProject={handleSelectProject}
            onOpenReport={() => {
              setSelectedProjectId(null);
              setActiveTab("report");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            onOpenTrack={() => {
              setActiveTab("status");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        )}

        {activeTab === "detail" && (
          <ProjectDetail
            projectId={selectedProjectId}
            onBack={() => {
              setSelectedProjectId(null);
              setActiveTab("explore");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            onReportIssue={handleReportWithProject}
          />
        )}

        {activeTab === "report" && (
          <ComplaintForm
            preselectedProjectId={selectedProjectId}
            onTrackComplaint={handleTrackFromReport}
            onBackHome={() => {
              setSelectedProjectId(null);
              setActiveTab("explore");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        )}

        {activeTab === "status" && (
          <ComplaintTracker
            initialTrackingId={trackComplaintCode}
            onBackHome={() => {
              setSelectedProjectId(null);
              setActiveTab("explore");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="fixed bottom-0 w-full z-50 flex justify-around items-center h-xl px-margin-mobile border-t border-surface-container-high bg-surface-container-lowest shadow-sm md:hidden">
        <button
          type="button"
          onClick={() => {
            setSelectedProjectId(null);
            setActiveTab("explore");
          }}
          className={`flex flex-col items-center justify-center px-4 py-1 rounded-full transition-colors ${
            activeTab === "explore" || activeTab === "detail"
              ? "bg-secondary-container text-on-secondary-container font-bold"
              : "text-on-surface-variant hover:text-primary"
          }`}
        >
          <span className="material-symbols-outlined text-[20px]">explore</span>
          <span className="font-label-sm text-[11px] mt-xs">Explore</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setSelectedProjectId(null);
            setActiveTab("report");
          }}
          className={`flex flex-col items-center justify-center px-4 py-1 rounded-full transition-colors ${
            activeTab === "report"
              ? "bg-secondary-container text-on-secondary-container font-bold"
              : "text-on-surface-variant hover:text-primary"
          }`}
        >
          <span className="material-symbols-outlined text-[20px]">report_problem</span>
          <span className="font-label-sm text-[11px] mt-xs">Reports</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("status")}
          className={`flex flex-col items-center justify-center px-4 py-1 rounded-full transition-colors ${
            activeTab === "status"
              ? "bg-secondary-container text-on-secondary-container font-bold"
              : "text-on-surface-variant hover:text-primary"
          }`}
        >
          <span className="material-symbols-outlined text-[20px]">analytics</span>
          <span className="font-label-sm text-[11px] mt-xs">Status</span>
        </button>

        {onOpenLogin && (
          <button
            type="button"
            onClick={onOpenLogin}
            className="flex flex-col items-center justify-center text-on-surface-variant hover:text-primary transition-colors px-4 py-1"
          >
            <span className="material-symbols-outlined text-[20px]">admin_panel_settings</span>
            <span className="font-label-sm text-[11px] mt-xs">Staff</span>
          </button>
        )}
      </nav>
    </div>
  );
};

export default CitizenView;

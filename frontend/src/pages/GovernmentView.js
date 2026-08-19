import React, { useState } from "react";
import { GovernmentNav } from "../components/government/GovernmentNav";
import { DashboardOverview } from "../components/government/DashboardOverview";
import { OfficerPerformanceTable } from "../components/government/OfficerPerformanceTable";
import { AnomalyCenter } from "../components/government/AnomalyCenter";
import { ProjectAuditTrail } from "../components/government/ProjectAuditTrail";

export const GovernmentView = ({ onViewCitizen, onBackToLanding }) => {
  const [activeTab, setActiveTab] = useState("overview"); // "overview" | "officers" | "anomalies" | "audit"
  const [selectedProjectId, setSelectedProjectId] = useState(null);

  const handleSelectDistrict = (district) => {
    // Switch to officers filtered by this district or overview drilldown
    setActiveTab("officers");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSelectProjectAudit = (projId) => {
    setSelectedProjectId(projId);
    setActiveTab("audit");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleHighlightOfficer = (officerId) => {
    setActiveTab("officers");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="bg-background text-on-background font-body-md min-h-screen antialiased flex flex-col md:flex-row">
      {/* Sidebar (Desktop) and Top/Bottom Bar (Mobile) */}
      <GovernmentNav
        activeTab={activeTab}
        onTabChange={(tab) => {
          if (tab === "overview") setSelectedProjectId(null);
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        onViewCitizen={onViewCitizen}
        onBackToLanding={onBackToLanding}
      />

      {/* Main Content Canvas Area */}
      <main className="flex-1 lg:ml-[280px] mt-16 md:mt-0 pt-md px-margin-mobile md:px-margin-desktop pb-32 min-h-screen">
        <div className="max-w-[1440px] mx-auto">
          {activeTab === "overview" && (
            <DashboardOverview
              onSelectDistrict={handleSelectDistrict}
              onSelectProjectAudit={handleSelectProjectAudit}
              onNavigateToAnomalies={() => {
                setActiveTab("anomalies");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            />
          )}

          {activeTab === "officers" && (
            <OfficerPerformanceTable
              onHighlightOfficer={handleHighlightOfficer}
            />
          )}

          {activeTab === "anomalies" && (
            <AnomalyCenter
              onViewProjectAudit={handleSelectProjectAudit}
              onHighlightOfficer={handleHighlightOfficer}
            />
          )}

          {activeTab === "audit" && (
            <ProjectAuditTrail
              projectId={selectedProjectId || 1}
              onBack={() => {
                setSelectedProjectId(null);
                setActiveTab("overview");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            />
          )}
        </div>
      </main>
    </div>
  );
};

export default GovernmentView;

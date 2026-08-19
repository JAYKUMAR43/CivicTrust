"use client";

import React from "react";
import { GovernmentNav } from "../../../components/government/GovernmentNav";
import { DashboardOverview } from "../../../components/government/DashboardOverview";

export default function GovernmentOverviewPage() {
  return (
    <div className="bg-background text-on-background font-body-md min-h-screen antialiased flex flex-col md:flex-row">
      <GovernmentNav
        activeTab="overview"
        onTabChange={(tab) => {
          if (typeof window !== "undefined") {
            if (tab === "officers") window.location.href = "/government/officers";
            else if (tab === "anomalies") window.location.href = "/government/anomalies";
            else window.location.href = "/government";
          }
        }}
        onBackToLanding={() => {
          if (typeof window !== "undefined") {
            window.location.href = "/";
          }
        }}
      />
      <main className="flex-1 lg:ml-[280px] mt-16 md:mt-0 pt-md px-margin-mobile md:px-margin-desktop pb-32 min-h-screen">
        <div className="max-w-[1440px] mx-auto">
          <DashboardOverview
            onSelectProjectAudit={(id) => {
              if (typeof window !== "undefined") {
                window.location.href = `/government/projects/${id}`;
              }
            }}
            onNavigateToAnomalies={() => {
              if (typeof window !== "undefined") {
                window.location.href = "/government/anomalies";
              }
            }}
          />
        </div>
      </main>
    </div>
  );
}

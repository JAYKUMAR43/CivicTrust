"use client";

import React from "react";
import { GovernmentNav } from "../../../../components/government/GovernmentNav";
import { ProjectAuditTrail } from "../../../../components/government/ProjectAuditTrail";

export default function ProjectAuditTrailPage({ params }) {
  const projectId = params?.id;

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
      />
      <main className="flex-1 lg:ml-[280px] mt-16 md:mt-0 pt-md px-margin-mobile md:px-margin-desktop pb-32 min-h-screen">
        <div className="max-w-[1000px] mx-auto">
          <ProjectAuditTrail
            projectId={projectId}
            onBack={() => {
              if (typeof window !== "undefined") {
                window.location.href = "/government";
              }
            }}
          />
        </div>
      </main>
    </div>
  );
}

"use client";

import React from "react";
import { CivicHeader } from "../../../../components/citizen/common/CivicHeader";
import { ProjectDetail } from "../../../../components/citizen/ProjectDetail";

export default function ProjectDetailPage({ params }) {
  const projectId = params?.id;

  return (
    <div className="min-h-screen bg-background text-on-background flex flex-col antialiased">
      <CivicHeader activeTab="explore" />
      <main className="flex-grow w-full max-w-7xl mx-auto px-margin-mobile md:px-margin-desktop py-md md:py-lg pb-32">
        <ProjectDetail
          projectId={projectId}
          onBack={() => {
            if (typeof window !== "undefined") {
              window.location.href = "/citizen";
            }
          }}
          onReportIssue={(id) => {
            if (typeof window !== "undefined") {
              window.location.href = `/citizen/complaints/new?project_id=${id}`;
            }
          }}
        />
      </main>
    </div>
  );
}

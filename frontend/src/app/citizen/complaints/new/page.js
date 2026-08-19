"use client";

import React from "react";
import { CivicHeader } from "../../../../components/citizen/common/CivicHeader";
import { ComplaintForm } from "../../../../components/citizen/ComplaintForm";

export default function NewComplaintPage({ searchParams }) {
  const projectId = searchParams?.project_id || null;

  return (
    <div className="min-h-screen bg-background text-on-background flex flex-col antialiased">
      <CivicHeader activeTab="report" />
      <main className="flex-grow w-full max-w-7xl mx-auto px-margin-mobile md:px-margin-desktop py-md md:py-lg pb-32">
        <ComplaintForm
          preselectedProjectId={projectId}
          onTrackComplaint={(trackingId) => {
            if (typeof window !== "undefined") {
              window.location.href = `/citizen/complaints/track?code=${encodeURIComponent(trackingId)}`;
            }
          }}
          onBackHome={() => {
            if (typeof window !== "undefined") {
              window.location.href = "/citizen";
            }
          }}
        />
      </main>
    </div>
  );
}

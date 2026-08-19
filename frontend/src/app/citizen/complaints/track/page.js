"use client";

import React from "react";
import { CivicHeader } from "../../../../components/citizen/common/CivicHeader";
import { ComplaintTracker } from "../../../../components/citizen/ComplaintTracker";

export default function TrackComplaintPage({ searchParams }) {
  const code = searchParams?.code || "";

  return (
    <div className="min-h-screen bg-background text-on-background flex flex-col antialiased">
      <CivicHeader activeTab="status" />
      <main className="flex-grow w-full max-w-7xl mx-auto px-margin-mobile md:px-margin-desktop py-md md:py-lg pb-32">
        <ComplaintTracker
          initialTrackingId={code}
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

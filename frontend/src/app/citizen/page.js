"use client";

import React, { useState } from "react";
import { CivicHeader } from "../../components/citizen/common/CivicHeader";
import { ProjectDirectory } from "../../components/citizen/ProjectDirectory";

export default function CitizenHomePage() {
  const [selectedDistrictId, setSelectedDistrictId] = useState("");

  return (
    <div className="min-h-screen bg-background text-on-background flex flex-col antialiased">
      <CivicHeader
        activeTab="explore"
        selectedDistrictId={selectedDistrictId}
        onDistrictChange={setSelectedDistrictId}
        onBackToLanding={() => {
          if (typeof window !== "undefined") {
            window.location.href = "/";
          }
        }}
      />
      <main className="flex-grow w-full max-w-7xl mx-auto px-margin-mobile md:px-margin-desktop py-md md:py-lg pb-32">
        <ProjectDirectory
          selectedDistrictId={selectedDistrictId}
          onSelectProject={(proj) => {
            if (typeof window !== "undefined") {
              window.location.href = `/citizen/projects/${proj.id}`;
            }
          }}
          onOpenReport={() => {
            if (typeof window !== "undefined") {
              window.location.href = `/citizen/complaints/new`;
            }
          }}
          onOpenTrack={() => {
            if (typeof window !== "undefined") {
              window.location.href = `/citizen/complaints/track`;
            }
          }}
        />
      </main>
    </div>
  );
}

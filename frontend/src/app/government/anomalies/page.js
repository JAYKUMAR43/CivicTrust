"use client";

import React from "react";
import { GovernmentNav } from "../../../components/government/GovernmentNav";
import { AnomalyCenter } from "../../../components/government/AnomalyCenter";

export default function GovernmentAnomaliesPage() {
  return (
    <div className="bg-background text-on-background font-body-md min-h-screen antialiased flex flex-col md:flex-row">
      <GovernmentNav
        activeTab="anomalies"
        onTabChange={(tab) => {
          if (typeof window !== "undefined") {
            if (tab === "overview") window.location.href = "/government";
            else if (tab === "officers") window.location.href = "/government/officers";
            else window.location.href = "/government/anomalies";
          }
        }}
      />
      <main className="flex-1 lg:ml-[280px] mt-16 md:mt-0 pt-md px-margin-mobile md:px-margin-desktop pb-32 min-h-screen">
        <div className="max-w-[1440px] mx-auto">
          <AnomalyCenter
            onViewProjectAudit={(id) => {
              if (typeof window !== "undefined") {
                window.location.href = `/government/projects/${id}`;
              }
            }}
          />
        </div>
      </main>
    </div>
  );
}

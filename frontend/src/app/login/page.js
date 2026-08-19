"use client";

import React from "react";
import { LoginPage } from "../../pages/LoginPage";

export default function AppLoginPage() {
  return (
    <div className="min-h-screen bg-surface flex flex-col justify-between">
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <LoginPage
          onBackToLanding={() => {
            if (typeof window !== "undefined") {
              window.location.href = "/";
            }
          }}
          onBackToCitizen={() => {
            if (typeof window !== "undefined") {
              window.location.href = "/citizen";
            }
          }}
        />
      </main>
      <footer className="py-4 border-t border-border-light text-center text-[11px] text-on-surface-variant">
        CivicTrust Platform • National Civic Transparency & Gemini AI Oversight
      </footer>
    </div>
  );
}

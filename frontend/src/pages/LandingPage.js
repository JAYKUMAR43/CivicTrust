import React from "react";
import { Users, HardHat, Landmark, ArrowRight, ShieldCheck } from "lucide-react";
import { APP_NAME } from "../components/common/statusConfig";

export const LandingPage = ({ onSelectRole }) => {
  return (
    <div className="min-h-screen bg-gov-bg text-on-surface flex flex-col justify-between antialiased selection:bg-teal-100 selection:text-teal-900">
      {/* Top Header */}
      <header className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gov-navy text-white flex items-center justify-center shadow-md">
            <span className="material-symbols-outlined text-[22px] text-gov-teal">account_balance</span>
          </div>
          <span className="font-heading font-black text-lg tracking-tight text-gov-navy">
            {APP_NAME}
          </span>
        </div>
      </header>

      {/* Main Hero & 3-Role Cards Section */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 flex flex-col items-center justify-center text-center">
        {/* Title & Tagline */}
        <div className="max-w-2xl mx-auto mb-12 md:mb-16 space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-surface-container border border-outline-variant/60 text-on-surface-variant text-xs font-bold uppercase tracking-wider mb-2">
            <ShieldCheck className="w-3.5 h-3.5 text-gov-blue" />
            Civic Transparency & Remediation System
          </div>
          <h1 className="font-heading text-3xl sm:text-4xl md:text-5xl font-black text-gov-navy tracking-tight leading-tight">
            Transparent governance,
            <span className="block text-gov-teal">one platform, three roles.</span>
          </h1>
          <p className="text-sm sm:text-base text-on-surface-variant font-normal max-w-xl mx-auto leading-relaxed pt-1">
            Choose your portal below to explore real-time public infrastructure progress, resolve field grievances, or conduct district compliance audits.
          </p>
        </div>

        {/* 3 Large Role Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 w-full max-w-5xl">
          {/* Card 1: Citizen (100% Public, No Login) */}
          <div
            onClick={() => {
              if (onSelectRole) onSelectRole("citizen");
              else window.location.href = "/citizen";
            }}
            className="group relative bg-surface-container-lowest hover:bg-white rounded-2xl border-2 border-outline-variant/60 hover:border-gov-teal p-6 sm:p-8 flex flex-col justify-between text-left transition-all duration-300 shadow-sm hover:shadow-xl hover:-translate-y-1 cursor-pointer"
          >
            <div>
              {/* Header with Icon and Badge */}
              <div className="flex items-center justify-between mb-5">
                <div className="w-14 h-14 rounded-2xl bg-teal-50 text-gov-teal group-hover:bg-gov-teal group-hover:text-white flex items-center justify-center transition-colors shadow-xs">
                  <Users className="w-7 h-7" />
                </div>
                <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  No Login Required
                </span>
              </div>

              {/* Title & Description */}
              <h2 className="font-heading font-extrabold text-xl text-gov-navy group-hover:text-gov-teal transition-colors mb-2">
                Citizen Portal
              </h2>
              <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
                Track public infrastructure schemes, view verified milestone fund logs, and report local community issues with instant photo AI analysis.
              </p>
            </div>

            {/* CTA Button */}
            <div className="mt-8 pt-4 border-t border-outline-variant/30">
              <a
                href="/citizen"
                onClick={(e) => {
                  if (onSelectRole) {
                    e.preventDefault();
                    onSelectRole("citizen");
                  }
                }}
                className="w-full py-3 px-4 rounded-xl bg-gov-navy group-hover:bg-gov-teal text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm transition-all"
              >
                <span>Enter Citizen Portal</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </a>
            </div>
          </div>

          {/* Card 2: Field Officer */}
          <div
            onClick={() => {
              if (onSelectRole) onSelectRole("officer");
              else window.location.href = "/login?role=officer";
            }}
            className="group relative bg-surface-container-lowest hover:bg-white rounded-2xl border-2 border-outline-variant/60 hover:border-gov-blue p-6 sm:p-8 flex flex-col justify-between text-left transition-all duration-300 shadow-sm hover:shadow-xl hover:-translate-y-1 cursor-pointer"
          >
            <div>
              {/* Header with Icon and Badge */}
              <div className="flex items-center justify-between mb-5">
                <div className="w-14 h-14 rounded-2xl bg-blue-50 text-gov-blue group-hover:bg-gov-blue group-hover:text-white flex items-center justify-center transition-colors shadow-xs">
                  <HardHat className="w-7 h-7" />
                </div>
                <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                  Ward Officers
                </span>
              </div>

              {/* Title & Description */}
              <h2 className="font-heading font-extrabold text-xl text-gov-navy group-hover:text-gov-blue transition-colors mb-2">
                Field Officer
              </h2>
              <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
                Manage assigned jurisdiction grievances, record milestone inspections, log physical progress, and upload photo-verified completion proofs.
              </p>
            </div>

            {/* CTA Button */}
            <div className="mt-8 pt-4 border-t border-outline-variant/30">
              <a
                href="/login?role=officer"
                onClick={(e) => {
                  if (onSelectRole) {
                    e.preventDefault();
                    onSelectRole("officer");
                  }
                }}
                className="w-full py-3 px-4 rounded-xl bg-surface-container-high group-hover:bg-gov-blue text-on-surface group-hover:text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all border border-outline-variant/50 group-hover:border-gov-blue"
              >
                <span>Officer Login</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </a>
            </div>
          </div>

          {/* Card 3: Government / Admin */}
          <div
            onClick={() => {
              if (onSelectRole) onSelectRole("government");
              else window.location.href = "/login?role=government";
            }}
            className="group relative bg-surface-container-lowest hover:bg-white rounded-2xl border-2 border-outline-variant/60 hover:border-amber-600 p-6 sm:p-8 flex flex-col justify-between text-left transition-all duration-300 shadow-sm hover:shadow-xl hover:-translate-y-1 cursor-pointer"
          >
            <div>
              {/* Header with Icon and Badge */}
              <div className="flex items-center justify-between mb-5">
                <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 group-hover:bg-amber-600 group-hover:text-white flex items-center justify-center transition-colors shadow-xs">
                  <Landmark className="w-7 h-7" />
                </div>
                <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                  State Oversight
                </span>
              </div>

              {/* Title & Description */}
              <h2 className="font-heading font-extrabold text-xl text-gov-navy group-hover:text-amber-700 transition-colors mb-2">
                Government / Admin
              </h2>
              <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
                Comprehensive state district health oversight, automated AI anomaly surveillance, officer SLA performance rankings, and project risk audits.
              </p>
            </div>

            {/* CTA Button */}
            <div className="mt-8 pt-4 border-t border-outline-variant/30">
              <a
                href="/login?role=government"
                onClick={(e) => {
                  if (onSelectRole) {
                    e.preventDefault();
                    onSelectRole("government");
                  }
                }}
                className="w-full py-3 px-4 rounded-xl bg-surface-container-high group-hover:bg-slate-900 text-on-surface group-hover:text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all border border-outline-variant/50 group-hover:border-slate-900"
              >
                <span>Government Login</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </a>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 border-t border-outline-variant/30 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-on-surface-variant">
        <div className="flex items-center gap-2">
          <span className="font-bold text-gov-navy">{APP_NAME} Platform</span>
          <span>•</span>
          <span>Open Governance Standard 2.0</span>
        </div>
        <div className="flex items-center gap-4 text-[11px]">
          <span>Real-time District Health Metrics</span>
          <span>•</span>
          <span>Cryptographic Progress Logs</span>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;

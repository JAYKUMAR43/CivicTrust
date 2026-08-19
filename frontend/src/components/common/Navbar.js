import React, { useState } from "react";
import { useAuth, DEMO_USERS } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import {
  Shield,
  LogOut,
  ChevronDown,
  HardHat,
  Landmark,
  Layers,
  Check,
  Globe,
  LogIn,
  Eye,
} from "lucide-react";

import { APP_NAME } from "./statusConfig";

export const Navbar = ({ onOpenLogin, onViewCitizen, onLogout, onBackToLanding, isCitizenView = false }) => {
  const { user, role, logout, switchDemoUser, isAuthenticated } = useAuth();
  const { lang, toggleLanguage } = useLanguage();
  const [demoMenuOpen, setDemoMenuOpen] = useState(false);

  const handleSignOut = () => {
    if (onLogout) {
      onLogout();
    } else {
      logout();
    }
  };

  const getRoleBadge = () => {
    if (role === "government") {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-400/15 text-amber-300 border border-amber-400/30">
          <Landmark className="w-3.5 h-3.5 text-amber-400" />
          Government Admin
        </span>
      );
    }
    if (role === "officer") {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-teal-400/15 text-teal-300 border border-teal-400/30">
          <HardHat className="w-3.5 h-3.5 text-teal-400" />
          Field Officer
        </span>
      );
    }
    return null;
  };

  const isOfficerOrGov = isAuthenticated && (role === "officer" || role === "government");

  return (
    <header className="sticky top-0 z-40 bg-gov-navy border-b border-slate-700/60 shadow-lg text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Brand */}
          <div
            className="flex items-center gap-3 cursor-pointer"
            onClick={onBackToLanding || (() => { window.location.href = "/"; })}
            title="Return to Portal Selection / Home"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-gov-teal to-blue-500 flex items-center justify-center shadow-glow-teal">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-extrabold tracking-tight font-heading text-white">
                  {APP_NAME}
                </span>
                <span className="hidden sm:inline-block text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 rounded bg-gov-teal/20 text-gov-teal border border-gov-teal/30">
                  {isOfficerOrGov && !isCitizenView ? "Official Console" : "Public Transparency"}
                </span>
              </div>
              <p className="text-[11px] text-slate-300 font-medium tracking-wide">
                {isOfficerOrGov && !isCitizenView
                  ? "Field Remediation & Algorithmic Oversight"
                  : "National Civic Transparency & Grievance Portal"}
              </p>
            </div>
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-2.5">
            {/* Language Switcher Button (EN / HI) */}
            <button
              onClick={toggleLanguage}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-teal-300 hover:text-teal-200 transition-all shadow-sm"
              title="Toggle English / Hindi language"
            >
              <Globe className="w-3.5 h-3.5 text-gov-teal" />
              <span>{lang === "en" ? "हिन्दी" : "English"}</span>
            </button>

            {/* Authenticated Officer/Government view */}
            {isOfficerOrGov ? (
              <>
                {/* Switcher between Citizen Portal view & Official Dashboard */}
                {isCitizenView ? (
                  <button
                    onClick={onOpenLogin}
                    className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gov-teal/20 hover:bg-gov-teal/30 border border-gov-teal/40 text-xs font-bold text-teal-300 transition-all shadow-sm"
                  >
                    <HardHat className="w-3.5 h-3.5 text-gov-teal" />
                    <span>Return to {role === "government" ? "Gov Admin" : "Officer"} Console</span>
                  </button>
                ) : (
                  <button
                    onClick={onViewCitizen}
                    className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-300 hover:text-white transition-all shadow-sm"
                    title="View Public Citizen Portal"
                  >
                    <Eye className="w-3.5 h-3.5 text-slate-400" />
                    <span>View Citizen Portal</span>
                  </button>
                )}

                {/* Quick Role Switcher Dropdown (Officer / Admin) */}
                <div className="relative">
                  <button
                    onClick={() => setDemoMenuOpen(!demoMenuOpen)}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 text-xs font-medium text-slate-200 transition-all hover:border-slate-600"
                    title="Switch demo persona instantly"
                  >
                    <Layers className="w-3.5 h-3.5 text-gov-teal" />
                    <span className="hidden md:inline">Quick Role Switch</span>
                    <ChevronDown className="w-3 h-3 text-slate-400" />
                  </button>

                  {demoMenuOpen && (
                    <div
                      className="absolute right-0 mt-2 w-72 bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl py-2 z-50 animate-fadeIn"
                      onClick={() => setDemoMenuOpen(false)}
                    >
                      <div className="px-3 py-1.5 text-[11px] font-semibold text-slate-400 uppercase tracking-wider border-b border-slate-800">
                        Official Demo Personas
                      </div>
                      {Object.entries(DEMO_USERS).map(([key, demo]) => {
                        const isActive = user?.email === demo.email;
                        return (
                          <button
                            key={key}
                            onClick={() => switchDemoUser(key)}
                            className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-slate-800/80 transition-colors ${
                              isActive ? "bg-gov-teal/10 text-gov-teal font-semibold" : "text-slate-300"
                            }`}
                          >
                            <div>
                              <div className="flex items-center gap-1.5">
                                {demo.role === "government" && <Landmark className="w-3 h-3 text-amber-400" />}
                                {demo.role === "officer" && <HardHat className="w-3 h-3 text-teal-400" />}
                                <span>{demo.label}</span>
                              </div>
                              <div className="text-[10px] text-slate-400 mt-0.5 ml-4.5">{demo.subtitle}</div>
                            </div>
                            {isActive && <Check className="w-3.5 h-3.5 text-gov-teal shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Role Badge */}
                <div className="hidden sm:block">{getRoleBadge()}</div>

                {/* User Profile info */}
                <div className="hidden lg:flex flex-col text-right">
                  <span className="text-xs font-semibold text-white leading-tight">
                    {user?.name || "Official User"}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {user?.district_name ? `${user.district_name} ${user.ward ? `• ${user.ward}` : ""}` : user?.email}
                  </span>
                </div>

                {/* Logout button */}
                <button
                  onClick={handleSignOut}
                  className="p-2 rounded-xl bg-slate-800/80 hover:bg-red-500/20 text-slate-300 hover:text-red-400 border border-slate-700 hover:border-red-500/30 transition-colors"
                  title="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              /* Public Citizen view - no user profile, no role badge, no logout button */
              <button
                onClick={onOpenLogin}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-white transition-all shadow-sm hover:border-gov-teal"
              >
                <LogIn className="w-3.5 h-3.5 text-gov-teal" />
                <span>Officer / Govt Login</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Navbar;

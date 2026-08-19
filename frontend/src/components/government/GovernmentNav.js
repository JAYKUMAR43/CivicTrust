import React from "react";
import { useAuth } from "../../context/AuthContext";
import { APP_NAME } from "../common/statusConfig";
import { Avatar } from "../common/Avatar";

export const GovernmentNav = ({
  activeTab = "overview",
  onTabChange,
  onViewCitizen,
  onBackToLanding,
}) => {
  const { user, logout } = useAuth();

  const isOverviewActive = activeTab === "overview" || activeTab === "audit";
  const isOfficersActive = activeTab === "officers";
  const isAnomaliesActive = activeTab === "anomalies";

  return (
    <>
      {/* Desktop Navigation Drawer */}
      <nav className="hidden lg:flex flex-col fixed left-0 top-0 h-full py-lg w-[280px] bg-surface-container border-r border-outline-variant z-40">
        {/* Brand Header */}
        <div
          className="px-gutter mb-lg flex items-center gap-sm cursor-pointer group"
          onClick={onBackToLanding || (() => { window.location.href = "/"; })}
          title="Return to Portal Selection / Home"
        >
          <span className="material-symbols-outlined text-gov-blue text-3xl font-bold group-hover:text-gov-teal transition-colors">
            account_balance
          </span>
          <div>
            <h1 className="font-headline-md text-headline-md font-bold text-primary group-hover:text-gov-teal transition-colors">
              {APP_NAME}
            </h1>
            <p className="font-label-sm text-label-sm text-on-surface-variant">
              Ministry of Tech & Oversight
            </p>
          </div>
        </div>

        {/* Admin Profile Block */}
        <div className="flex items-center gap-sm px-gutter mb-xl">
          <Avatar
            name={user?.name || "Director Chen"}
            photoUrl={user?.photo_url}
            size="md"
          />
          <div className="truncate">
            <p className="font-label-md text-label-md text-primary font-bold truncate">
              {user?.name || "Director Chen"}
            </p>
            <p className="font-body-sm text-body-sm text-on-surface-variant truncate">
              Apex State Administration
            </p>
          </div>
        </div>

        {/* Navigation Items */}
        <ul className="flex flex-col gap-sm flex-1 overflow-y-auto px-gutter">
          <li>
            <button
              type="button"
              onClick={() => onTabChange("overview")}
              className={`w-full flex items-center gap-sm py-sm rounded-lg transition-colors cursor-pointer text-left ${
                isOverviewActive
                  ? "pl-[20px] pr-md rounded-r-lg text-primary font-bold border-l-4 border-secondary bg-surface-container-high shadow-xs"
                  : "px-md text-on-surface-variant hover:bg-secondary-fixed active:bg-secondary-container"
              }`}
            >
              <span
                className="material-symbols-outlined text-[22px]"
                style={isOverviewActive ? { fontVariationSettings: "'FILL' 1" } : {}}
              >
                analytics
              </span>
              <span className="font-label-md text-label-md">Overview</span>
            </button>
          </li>

          <li>
            <button
              type="button"
              onClick={() => onTabChange("officers")}
              className={`w-full flex items-center gap-sm py-sm rounded-lg transition-colors cursor-pointer text-left ${
                isOfficersActive
                  ? "pl-[20px] pr-md rounded-r-lg text-primary font-bold border-l-4 border-secondary bg-surface-container-high shadow-xs"
                  : "px-md text-on-surface-variant hover:bg-secondary-fixed active:bg-secondary-container"
              }`}
            >
              <span
                className="material-symbols-outlined text-[22px]"
                style={isOfficersActive ? { fontVariationSettings: "'FILL' 1" } : {}}
              >
                group
              </span>
              <span className="font-label-md text-label-md">Officer Performance</span>
            </button>
          </li>

          <li>
            <button
              type="button"
              onClick={() => onTabChange("anomalies")}
              className={`w-full flex items-center gap-sm py-sm rounded-lg transition-colors cursor-pointer text-left ${
                isAnomaliesActive
                  ? "pl-[20px] pr-md rounded-r-lg text-primary font-bold border-l-4 border-secondary bg-surface-container-high shadow-xs"
                  : "px-md text-on-surface-variant hover:bg-secondary-fixed active:bg-secondary-container"
              }`}
            >
              <span
                className="material-symbols-outlined text-[22px]"
                style={isAnomaliesActive ? { fontVariationSettings: "'FILL' 1" } : {}}
              >
                verified_user
              </span>
              <span className="font-label-md text-label-md">Anomaly Center</span>
            </button>
          </li>
        </ul>

        {/* Drawer Bottom Actions */}
        <div className="px-gutter pt-md border-t border-outline-variant flex flex-col gap-2">
          {onViewCitizen && (
            <button
              type="button"
              onClick={onViewCitizen}
              className="w-full py-2 px-3 text-xs font-label-md text-on-surface-variant hover:text-primary hover:bg-surface-container-high rounded-lg transition-colors flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px]">public</span>
              <span>View Citizen Portal</span>
            </button>
          )}

          <button
            type="button"
            onClick={logout}
            className="w-full py-2 px-3 text-xs font-label-md text-critical hover:bg-error-container/40 rounded-lg transition-colors flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-[18px]">logout</span>
            <span>Sign Out</span>
          </button>
        </div>
      </nav>

      {/* Mobile Top App Bar */}
      <header className="lg:hidden flex justify-between items-center w-full px-margin-mobile h-16 bg-surface border-b border-outline-variant fixed top-0 z-40">
        <div
          className="flex items-center gap-2 cursor-pointer"
          onClick={onBackToLanding || (() => { window.location.href = "/"; })}
          title="Return to Portal Selection / Home"
        >
          <span className="material-symbols-outlined text-gov-blue text-2xl">
            account_balance
          </span>
          <h1 className="font-headline-lg-mobile text-headline-lg-mobile font-bold text-primary">
            {APP_NAME}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <Avatar
            name={user?.name || "Director Chen"}
            photoUrl={user?.photo_url}
            size="sm"
          />
        </div>
      </header>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="lg:hidden fixed bottom-0 left-0 w-full z-50 flex justify-around items-center h-16 pb-safe bg-surface border-t border-outline-variant shadow-lg">
        <button
          type="button"
          onClick={() => onTabChange("overview")}
          className={`flex flex-col items-center justify-center px-4 py-1 rounded-full transition-all ${
            isOverviewActive
              ? "bg-secondary-container text-on-secondary-container font-bold"
              : "text-on-surface-variant hover:bg-surface-container"
          }`}
        >
          <span
            className="material-symbols-outlined text-[20px]"
            style={isOverviewActive ? { fontVariationSettings: "'FILL' 1" } : {}}
          >
            analytics
          </span>
          <span className="font-label-sm text-[11px] mt-0.5">Overview</span>
        </button>

        <button
          type="button"
          onClick={() => onTabChange("officers")}
          className={`flex flex-col items-center justify-center px-4 py-1 rounded-full transition-all ${
            isOfficersActive
              ? "bg-secondary-container text-on-secondary-container font-bold"
              : "text-on-surface-variant hover:bg-surface-container"
          }`}
        >
          <span
            className="material-symbols-outlined text-[20px]"
            style={isOfficersActive ? { fontVariationSettings: "'FILL' 1" } : {}}
          >
            group
          </span>
          <span className="font-label-sm text-[11px] mt-0.5">Officers</span>
        </button>

        <button
          type="button"
          onClick={() => onTabChange("anomalies")}
          className={`flex flex-col items-center justify-center px-4 py-1 rounded-full transition-all ${
            isAnomaliesActive
              ? "bg-secondary-container text-on-secondary-container font-bold"
              : "text-on-surface-variant hover:bg-surface-container"
          }`}
        >
          <span
            className="material-symbols-outlined text-[20px]"
            style={isAnomaliesActive ? { fontVariationSettings: "'FILL' 1" } : {}}
          >
            verified_user
          </span>
          <span className="font-label-sm text-[11px] mt-0.5">Anomalies</span>
        </button>

        <button
          type="button"
          onClick={logout}
          className="flex flex-col items-center justify-center text-on-surface-variant hover:text-critical px-4 py-1 transition-colors"
        >
          <span className="material-symbols-outlined text-[20px]">logout</span>
          <span className="font-label-sm text-[11px] mt-0.5">Exit</span>
        </button>
      </nav>
    </>
  );
};

export default GovernmentNav;

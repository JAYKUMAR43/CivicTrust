import React, { useState, useEffect } from "react";
import { citizenAPI } from "../../../api/client";
import { APP_NAME } from "../../common/statusConfig";

export const CivicHeader = ({
  activeTab = "explore",
  onTabChange,
  selectedDistrictId,
  onDistrictChange,
  onOpenLogin,
  onBackToLanding,
}) => {
  const [districts, setDistricts] = useState([]);
  const [districtDropdownOpen, setDistrictDropdownOpen] = useState(false);

  const fetchDistricts = () => {
    citizenAPI
      .getDistricts()
      .then((res) => {
        if (Array.isArray(res.data)) {
          setDistricts(res.data);
        }
      })
      .catch((err) => console.error("Error fetching districts in CivicHeader:", err));
  };

  useEffect(() => {
    fetchDistricts();
  }, []);

  const currentDistrict = districts.find(
    (d) => d.id === parseInt(selectedDistrictId)
  );

  const districtDisplayName = currentDistrict
    ? `${currentDistrict.name} (${currentDistrict.state})`
    : "All Districts";

  return (
    <>
      {/* Desktop TopAppBar */}
      <header className="docked full-width top-0 bg-surface-container-low text-primary flat flex justify-between items-center w-full px-margin-mobile md:px-margin-desktop h-16 shrink-0 z-40 hidden md:flex border-b border-surface-container-high sticky">
        {/* Logo & Brand - Click goes back to Landing Page (Role Selection) */}
        <div
          className="flex items-center gap-sm cursor-pointer group"
          onClick={onBackToLanding || (() => { window.location.href = "/"; })}
          title="Return to Portal Selection / Home"
        >
          <div className="w-8 h-8 rounded-lg bg-gov-navy text-white flex items-center justify-center shadow-xs group-hover:bg-gov-teal transition-colors">
            <span className="material-symbols-outlined text-[20px] text-gov-teal group-hover:text-white transition-colors">
              account_balance
            </span>
          </div>
          <div>
            <span className="font-headline-md text-headline-md font-bold text-gov-navy group-hover:text-gov-teal transition-colors">
              {APP_NAME}
            </span>
            <span className="ml-2 text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200">
              Citizen Portal
            </span>
          </div>
        </div>

        {/* Desktop Nav Items */}
        <nav className="flex gap-md h-full">
          <button
            onClick={() => onTabChange && onTabChange("explore")}
            className={`h-full flex items-center px-base font-label-md text-label-md transition-colors ${
              activeTab === "explore"
                ? "text-primary font-bold border-b-2 border-primary bg-surface-container-high/40"
                : "text-on-surface-variant hover:bg-surface-container-high hover:text-primary"
            }`}
          >
            Explore
          </button>
          <button
            onClick={() => onTabChange && onTabChange("report")}
            className={`h-full flex items-center px-base font-label-md text-label-md transition-colors ${
              activeTab === "report"
                ? "text-primary font-bold border-b-2 border-primary bg-surface-container-high/40"
                : "text-on-surface-variant hover:bg-surface-container-high hover:text-primary"
            }`}
          >
            Reports
          </button>
          <button
            onClick={() => onTabChange && onTabChange("status")}
            className={`h-full flex items-center px-base font-label-md text-label-md transition-colors ${
              activeTab === "status"
                ? "text-primary font-bold border-b-2 border-primary bg-surface-container-high/40"
                : "text-on-surface-variant hover:bg-surface-container-high hover:text-primary"
            }`}
          >
            Status
          </button>
        </nav>

        {/* Right Controls: District Selector + Switch Role / Login */}
        <div className="flex items-center gap-sm">
          {/* District Selector */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setDistrictDropdownOpen(!districtDropdownOpen)}
              className="flex items-center gap-xs font-label-md text-label-md text-primary hover:bg-surface-container-high transition-colors px-base py-1.5 rounded-lg bg-surface-container border border-outline-variant/40"
            >
              <span>{districtDisplayName}</span>
              <span className="material-symbols-outlined text-[18px]">expand_more</span>
            </button>

            {districtDropdownOpen && (
              <div
                className="absolute right-0 mt-1 w-56 bg-surface-container-lowest border border-outline-variant rounded-xl shadow-lg py-1 z-50 animate-fadeIn"
                onClick={() => setDistrictDropdownOpen(false)}
              >
                <button
                  type="button"
                  onClick={() => onDistrictChange && onDistrictChange("")}
                  className={`w-full text-left px-base py-sm text-xs font-label-md flex items-center justify-between hover:bg-surface-container-low transition-colors ${
                    !selectedDistrictId ? "text-gov-blue font-bold bg-surface-container-low" : "text-on-surface"
                  }`}
                >
                  <span>All Districts</span>
                </button>
                {districts.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => onDistrictChange && onDistrictChange(d.id.toString())}
                    className={`w-full text-left px-base py-sm text-xs font-label-md flex items-center justify-between hover:bg-surface-container-low transition-colors ${
                      parseInt(selectedDistrictId) === d.id
                        ? "text-gov-blue font-bold bg-surface-container-low"
                        : "text-on-surface"
                    }`}
                  >
                    <span>{d.name} ({d.state})</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Switch Role Button (Returns to Landing Page or Official Login) */}
          <button
            onClick={onBackToLanding || onOpenLogin}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-surface-container hover:bg-surface-container-high text-on-surface border border-outline-variant/50 transition-colors"
            title="Switch portal role or login as official"
          >
            <span className="material-symbols-outlined text-[16px] text-gov-blue">manage_accounts</span>
            <span>Switch Role</span>
          </button>
        </div>
      </header>

      {/* Mobile Top Header */}
      <header className="flex md:hidden justify-between items-center w-full px-margin-mobile h-16 bg-surface-container-low shrink-0 z-40 border-b border-surface-container-high sticky top-0">
        <div
          className="flex items-center gap-xs cursor-pointer"
          onClick={onBackToLanding || (() => { window.location.href = "/"; })}
        >
          <span className="material-symbols-outlined text-[20px] text-gov-blue">
            account_balance
          </span>
          <span className="font-headline-md text-headline-md font-bold text-gov-blue">
            {APP_NAME}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <button
              type="button"
              onClick={() => setDistrictDropdownOpen(!districtDropdownOpen)}
              className="flex items-center gap-xs font-label-md text-label-md text-primary bg-surface-container px-sm py-xs rounded-full border border-outline-variant/40"
            >
              <span className="truncate max-w-[110px]">{currentDistrict ? currentDistrict.name : "All Districts"}</span>
              <span className="material-symbols-outlined text-[16px]">expand_more</span>
            </button>

            {districtDropdownOpen && (
              <div
                className="absolute right-0 mt-1 w-48 bg-surface-container-lowest border border-outline-variant rounded-xl shadow-lg py-1 z-50 animate-fadeIn"
                onClick={() => setDistrictDropdownOpen(false)}
              >
                <button
                  type="button"
                  onClick={() => onDistrictChange && onDistrictChange("")}
                  className="w-full text-left px-base py-sm text-xs text-on-surface hover:bg-surface-container-low"
                >
                  All Districts
                </button>
                {districts.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => onDistrictChange && onDistrictChange(d.id.toString())}
                    className="w-full text-left px-base py-sm text-xs text-on-surface hover:bg-surface-container-low"
                  >
                    {d.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={onBackToLanding || onOpenLogin}
            className="p-1.5 rounded-full bg-surface-container text-on-surface"
            title="Switch Role"
          >
            <span className="material-symbols-outlined text-[18px]">manage_accounts</span>
          </button>
        </div>
      </header>
    </>
  );
};

export default CivicHeader;

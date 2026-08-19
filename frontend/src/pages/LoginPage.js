import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { APP_NAME } from "../components/common/statusConfig";

export const LoginPage = ({ onBackToLanding, onBackToCitizen, initialRole = "officer" }) => {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [selectedRole, setSelectedRole] = useState(initialRole); // "officer" | "government"
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const searchParams = new URLSearchParams(window.location.search);
      const roleParam = searchParams.get("role");
      if (roleParam === "government" || roleParam === "admin") {
        setSelectedRole("government");
      } else if (roleParam === "officer") {
        setSelectedRole("officer");
      } else if (initialRole) {
        setSelectedRole(initialRole);
      } else {
        setSelectedRole("officer");
      }
    }
  }, [initialRole]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setErrorMsg("Please enter both official email and password.");
      return;
    }

    setLoading(true);
    setErrorMsg("");
    try {
      await login(email, password);
    } catch (err) {
      console.error(err);
      setErrorMsg(
        err.response?.data?.detail ||
          "Authentication failed. Please verify official email and password."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex flex-col items-center justify-center p-margin-mobile md:p-margin-desktop antialiased">
      <main className="w-full max-w-[440px]">
        {/* Navigation back links */}
        <div className="flex items-center justify-between mb-4">
          <button
            type="button"
            onClick={onBackToLanding || (() => { window.location.href = "/"; })}
            className="inline-flex items-center gap-1 font-label-sm text-label-sm text-on-surface-variant hover:text-gov-navy transition-colors font-medium cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">arrow_back</span>
            <span>Change Portal / Role</span>
          </button>

          <button
            type="button"
            onClick={onBackToCitizen || (() => { window.location.href = "/citizen"; })}
            className="inline-flex items-center gap-1 font-label-sm text-label-sm text-gov-teal hover:underline transition-colors font-bold ml-auto cursor-pointer"
          >
            <span>Citizen Portal</span>
            <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
          </button>
        </div>

        {/* Login Card */}
        <div className="bg-surface-container-lowest border border-border-light rounded-2xl shadow-[0_4px_20px_rgba(11,36,71,0.06)] overflow-hidden">
          <div className="p-8 md:p-10 flex flex-col gap-6">
            {/* Header Section */}
            <header className="flex flex-col items-center text-center">
              {/* Logo */}
              <div className="mb-4 h-14 w-14 bg-surface-container-low rounded-2xl flex items-center justify-center border border-border-light/50 text-gov-blue shadow-xs">
                <span className="material-symbols-outlined text-[32px]">account_balance</span>
              </div>

              {/* Dynamic Role Indicator Badge */}
              <div className="mb-2 inline-flex items-center gap-1.5 bg-primary-fixed text-on-primary-fixed px-3.5 py-1 rounded-full font-label-sm text-label-sm font-semibold">
                <span
                  className="material-symbols-outlined text-[16px] leading-none text-gov-blue"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                >
                  {selectedRole === "government" ? "shield" : "local_police"}
                </span>
                <span>
                  {selectedRole === "government"
                    ? "Secure Government Access"
                    : "Secure Officer Access"}
                </span>
              </div>

              {/* Title */}
              <h1 className="font-headline-md text-headline-md text-on-surface font-bold">
                {APP_NAME} Official Portal
              </h1>
              <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
                Authorized {selectedRole === "government" ? "government administration" : "ward officer"} authentication.
              </p>
            </header>

            {errorMsg && (
              <div className="p-3 rounded-lg bg-error-container text-critical font-body-sm text-body-sm flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px]">error</span>
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Form Section */}
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {/* Email */}
              <div className="flex flex-col gap-1.5">
                <label
                  className="font-label-md text-label-md text-on-surface font-semibold"
                  htmlFor="email"
                >
                  Official Email
                </label>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined absolute left-3.5 text-outline text-[20px] pointer-events-none">
                    mail
                  </span>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={selectedRole === "government" ? "admin@gov.in" : "officer.pune1@gov.in"}
                    className="w-full bg-surface border border-border-light rounded-xl pl-11 pr-4 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-outline/70 focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-all"
                  />
                </div>
              </div>

              {/* Password */}
              <div className="flex flex-col gap-1.5">
                <label
                  className="font-label-md text-label-md text-on-surface font-semibold"
                  htmlFor="password"
                >
                  Password
                </label>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined absolute left-3.5 text-outline text-[20px] pointer-events-none">
                    lock
                  </span>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-surface border border-border-light rounded-xl pl-11 pr-4 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-outline/70 focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-all"
                  />
                </div>
              </div>

              {/* Actions */}
              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 bg-primary-container text-on-primary font-label-md text-label-md rounded-xl py-3 px-6 flex items-center justify-center gap-2 hover:bg-gov-blue transition-colors active:scale-[0.98] font-bold shadow-sm disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <span className="material-symbols-outlined animate-spin text-[18px]">
                      progress_activity
                    </span>
                    <span>Verifying...</span>
                  </>
                ) : (
                  <>
                    <span>Log in as {selectedRole === "government" ? "Government Admin" : "Officer"}</span>
                    <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Footer Area */}
          <div className="bg-surface-container-low border-t border-border-light px-8 py-3">
            <p className="font-label-sm text-label-sm text-on-surface-variant flex items-center justify-center gap-1.5 text-center">
              <span className="material-symbols-outlined text-[14px]">info</span>
              <span>Government official access only. All activity is logged.</span>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};

export default LoginPage;

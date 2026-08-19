import React, { useState, useEffect } from "react";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { LanguageProvider } from "./context/LanguageContext";
import { Navbar } from "./components/common/Navbar";
import { ChatWidget } from "./components/common/ChatWidget";
import { LandingPage } from "./pages/LandingPage";
import { LoginPage } from "./pages/LoginPage";
import { CitizenView } from "./pages/CitizenView";
import { OfficerView } from "./pages/OfficerView";
import { GovernmentView } from "./pages/GovernmentView";
import { Shield, CheckCircle2, Sparkles } from "lucide-react";

const MainAppContent = () => {
  const { role, isAuthenticated, loading, logout } = useAuth();
  const [activeView, setActiveView] = useState("landing"); // "landing" | "citizen" | "login"
  const [loginRole, setLoginRole] = useState("officer"); // "officer" | "government"

  // Handle URL pathname, search params, and hash on load and history changes
  useEffect(() => {
    const handleUrlChange = () => {
      const path = (window.location.pathname || "").toLowerCase();
      const hash = (window.location.hash || "").toLowerCase();
      const searchParams = new URLSearchParams(window.location.search);
      const roleParam = searchParams.get("role")?.toLowerCase();

      if (path.includes("citizen") || hash.includes("citizen")) {
        setActiveView("citizen");
      } else if (
        path.includes("login") ||
        hash.includes("login") ||
        roleParam ||
        hash.includes("officer") ||
        hash.includes("government") ||
        hash.includes("admin")
      ) {
        if (roleParam === "government" || hash.includes("government") || hash.includes("admin")) {
          setLoginRole("government");
        } else {
          setLoginRole("officer");
        }
        setActiveView("login");
      } else if (path === "/" || path === "" || hash === "" || hash === "#") {
        setActiveView("landing");
      }
    };

    handleUrlChange();
    window.addEventListener("popstate", handleUrlChange);
    window.addEventListener("hashchange", handleUrlChange);
    return () => {
      window.removeEventListener("popstate", handleUrlChange);
      window.removeEventListener("hashchange", handleUrlChange);
    };
  }, []);

  const handleRoleSelection = (selectedRole) => {
    if (selectedRole === "citizen") {
      setActiveView("citizen");
      if (window.location.pathname !== "/citizen") {
        window.history.pushState(null, "", "/citizen");
      }
    } else if (selectedRole === "officer") {
      if (isAuthenticated && role === "officer") {
        setActiveView("auto");
        window.history.pushState(null, "", "/officer");
      } else {
        setLoginRole("officer");
        setActiveView("login");
        window.history.pushState(null, "", "/login?role=officer");
      }
    } else if (selectedRole === "government") {
      if (isAuthenticated && role === "government") {
        setActiveView("auto");
        window.history.pushState(null, "", "/government");
      } else {
        setLoginRole("government");
        setActiveView("login");
        window.history.pushState(null, "", "/login?role=government");
      }
    }
  };

  const handleBackToLanding = () => {
    setActiveView("landing");
    if (window.location.pathname !== "/" || window.location.search !== "") {
      window.history.pushState(null, "", "/");
    }
  };

  const handleLogout = () => {
    logout();
    setActiveView("landing");
    window.history.pushState(null, "", "/");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 border-4 border-gov-blue border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-bold uppercase tracking-widest text-on-surface-variant font-headline">
            Initializing CivicTrust Systems...
          </p>
        </div>
      </div>
    );
  }

  // 1. Landing Page View (Root Entry Point)
  if (activeView === "landing") {
    return <LandingPage onSelectRole={handleRoleSelection} />;
  }

  // 2. Official Staff Login Screen
  if (activeView === "login" && !isAuthenticated) {
    return (
      <div className="min-h-screen bg-gov-bg flex flex-col justify-between">
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <LoginPage
            initialRole={loginRole}
            onBackToLanding={handleBackToLanding}
            onBackToCitizen={() => {
              setActiveView("citizen");
              window.history.pushState(null, "", "/citizen");
            }}
          />
        </main>

        <footer className="py-4 border-t border-slate-200 text-center text-[11px] text-on-surface-variant">
          CivicTrust Platform • National Civic Transparency & Gemini AI Oversight
        </footer>
      </div>
    );
  }

  const isOfficer = isAuthenticated && role === "officer";
  const isGov = isAuthenticated && role === "government";
  const showingCitizenView = activeView === "citizen" || (!isOfficer && !isGov);

  // 3. Citizen View (100% Public Access)
  if (showingCitizenView) {
    return (
      <div className="min-h-screen bg-background text-on-background flex flex-col justify-between relative">
        {/* If an authenticated official is previewing the citizen view */}
        {(isOfficer || isGov) && (
          <div className="bg-primary-container text-on-primary px-4 py-2 text-xs font-label-md flex items-center justify-between shadow-sm z-50">
            <span className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[16px] text-gov-blue">visibility</span>
              <span>Previewing Public Citizen Portal as {role === "government" ? "Government Admin" : "Field Officer"}</span>
            </span>
            <button
              onClick={() => setActiveView("auto")}
              className="px-3 py-1 bg-gov-blue text-white rounded font-bold hover:bg-opacity-90 transition-all text-[11px]"
            >
              Return to Official Console
            </button>
          </div>
        )}

        <CitizenView
          onOpenLogin={() => {
            setLoginRole("officer");
            setActiveView("login");
            window.history.pushState(null, "", "/login?role=officer");
          }}
          onBackToLanding={handleBackToLanding}
        />

        {/* Floating AI Grounded Assistant */}
        <ChatWidget />
      </div>
    );
  }

  // 4. Official Staff Console View (Officer / Government)
  return (
    <div className="min-h-screen bg-gov-bg flex flex-col justify-between relative">
      <Navbar
        onOpenLogin={() => setActiveView("auto")}
        onViewCitizen={() => {
          setActiveView("citizen");
          window.history.pushState(null, "", "/citizen");
        }}
        onLogout={handleLogout}
        onBackToLanding={handleBackToLanding}
        isCitizenView={false}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {isGov ? <GovernmentView onBackToLanding={handleBackToLanding} /> : <OfficerView />}
      </main>

      {/* Floating AI Grounded Assistant */}
      <ChatWidget />

      <footer className="bg-slate-900 border-t border-slate-800 text-slate-400 py-6 text-xs mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-gov-teal" />
            <span className="font-bold text-slate-200">Smart Governance Tri-Panel Platform</span>
            <span className="text-slate-600">|</span>
            <span className="text-slate-400 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-amber-400" /> Powered by Gemini AI
            </span>
          </div>

          <div className="flex items-center gap-4 text-[11px]">
            <span className="flex items-center gap-1 text-emerald-400">
              <CheckCircle2 className="w-3.5 h-3.5" /> Anomaly Engine Active
            </span>
            <span className="text-slate-600">•</span>
            <span>Real-time District Health Metrics</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <LanguageProvider>
        <MainAppContent />
      </LanguageProvider>
    </AuthProvider>
  );
}

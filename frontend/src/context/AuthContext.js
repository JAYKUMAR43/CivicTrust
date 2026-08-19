import React, { createContext, useContext, useState, useEffect } from "react";
import { authAPI } from "../api/client";

const AuthContext = createContext(null);

export const OFFICIAL_ACCOUNTS = {
  "admin@gov.in": {
    id: 1,
    name: "Principal Secretary Verma",
    email: "admin@gov.in",
    password: "admin123",
    role: "government",
    district_id: null,
    district_name: null,
    ward: null,
    phone: "+91 98111 00001",
    label: "Government / Admin",
    subtitle: "State Oversight & Anomaly Center",
  },
  "officer.pune1@gov.in": {
    id: 2,
    name: "Executive Eng. Rajesh Deshmukh",
    email: "officer.pune1@gov.in",
    password: "officer123",
    role: "officer",
    district_id: 1,
    district_name: "Pune",
    ward: "Ward 1-5",
    phone: "+91 98220 11001",
    label: "Officer (Pune - Ward 1-5)",
    subtitle: "Grievances & Progress Logger",
  },
  "officer.pune2@gov.in": {
    id: 3,
    name: "Municipal Officer Sneha Kulkarni",
    email: "officer.pune2@gov.in",
    password: "officer123",
    role: "officer",
    district_id: 1,
    district_name: "Pune",
    ward: "Ward 6-10",
    phone: "+91 98220 11002",
    label: "Officer (Pune - Ward 6-10)",
    subtitle: "Grievances & Progress Logger",
  },
  "officer.pune3@gov.in": {
    id: 4,
    name: "Assistant Eng. Anand Joshi",
    email: "officer.pune3@gov.in",
    password: "officer123",
    role: "officer",
    district_id: 1,
    district_name: "Pune",
    ward: "Ward 11-15",
    phone: "+91 98220 11003",
    label: "Officer (Pune - Ward 11-15)",
    subtitle: "Grievances & Progress Logger",
  },
  "officer.varanasi1@gov.in": {
    id: 5,
    name: "Chief Project Officer Manoj Pandey",
    email: "officer.varanasi1@gov.in",
    password: "officer123",
    role: "officer",
    district_id: 2,
    district_name: "Varanasi",
    ward: "Ward 1-6",
    phone: "+91 94150 22001",
    label: "Officer (Varanasi - Ward 1-6)",
    subtitle: "Grievances & Progress Logger",
  },
  "officer.varanasi2@gov.in": {
    id: 6,
    name: "Sanitation Officer Rekha Gupta",
    email: "officer.varanasi2@gov.in",
    password: "officer123",
    role: "officer",
    district_id: 2,
    district_name: "Varanasi",
    ward: "Ward 7-12",
    phone: "+91 94150 22002",
    label: "Officer (Varanasi - Ward 7-12)",
    subtitle: "Grievances & Progress Logger",
  },
  "officer.varanasi3@gov.in": {
    id: 7,
    name: "Water Works Eng. Alok Tripathi",
    email: "officer.varanasi3@gov.in",
    password: "officer123",
    role: "officer",
    district_id: 2,
    district_name: "Varanasi",
    ward: "Ward 13-18",
    phone: "+91 94150 22003",
    label: "Officer (Varanasi - Ward 13-18)",
    subtitle: "Grievances & Progress Logger",
  },
  "officer.jaipur1@gov.in": {
    id: 8,
    name: "PWD Officer Vikram Singh Rathore",
    email: "officer.jaipur1@gov.in",
    password: "officer123",
    role: "officer",
    district_id: 3,
    district_name: "Jaipur",
    ward: "Ward 1-5",
    phone: "+91 94140 33001",
    label: "Officer (Jaipur - Ward 1-5)",
    subtitle: "Grievances & Progress Logger",
  },
  "officer.jaipur2@gov.in": {
    id: 9,
    name: "Urban Development Officer Sunita Meena",
    email: "officer.jaipur2@gov.in",
    password: "officer123",
    role: "officer",
    district_id: 3,
    district_name: "Jaipur",
    ward: "Ward 6-10",
    phone: "+91 94140 33002",
    label: "Officer (Jaipur - Ward 6-10)",
    subtitle: "Grievances & Progress Logger",
  },
  "officer.jaipur3@gov.in": {
    id: 10,
    name: "Junior Eng. Rameshwar Sharma",
    email: "officer.jaipur3@gov.in",
    password: "officer123",
    role: "officer",
    district_id: 3,
    district_name: "Jaipur",
    ward: "Ward 11-16",
    phone: "+91 94140 33003",
    label: "Officer (Jaipur - Ward 11-16)",
    subtitle: "Grievances & Progress Logger",
  },
};

export const DEMO_USERS = OFFICIAL_ACCOUNTS;

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedToken = localStorage.getItem("sg_access_token");
    const savedUser = localStorage.getItem("sg_user");
    if (savedToken && savedUser) {
      try {
        setToken(savedToken);
        setUser(JSON.parse(savedUser));
      } catch (e) {
        localStorage.removeItem("sg_access_token");
        localStorage.removeItem("sg_user");
      }
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    const cleanEmail = (email || "").trim().toLowerCase();
    const cleanPassword = (password || "").trim();

    try {
      const res = await authAPI.login(cleanEmail, cleanPassword);
      const { access_token, refresh_token, user: userData } = res.data;
      localStorage.setItem("sg_access_token", access_token);
      localStorage.setItem("sg_refresh_token", refresh_token);
      localStorage.setItem("sg_user", JSON.stringify(userData));
      setToken(access_token);
      setUser(userData);
      return userData;
    } catch (err) {
      // Check seeded official accounts fallback
      const official = OFFICIAL_ACCOUNTS[cleanEmail];
      if (official && official.password === cleanPassword) {
        const mockUser = {
          id: official.id,
          name: official.name,
          email: official.email,
          role: official.role,
          district_id: official.district_id,
          district_name: official.district_name,
          ward: official.ward,
          phone: official.phone,
        };
        const mockToken = "official_token_" + btoa(cleanEmail);
        localStorage.setItem("sg_access_token", mockToken);
        localStorage.setItem("sg_user", JSON.stringify(mockUser));
        setToken(mockToken);
        setUser(mockUser);
        return mockUser;
      }
      throw err;
    }
  };

  const register = async (data) => {
    const res = await authAPI.register(data);
    const { access_token, refresh_token, user: userData } = res.data;
    localStorage.setItem("sg_access_token", access_token);
    localStorage.setItem("sg_refresh_token", refresh_token);
    localStorage.setItem("sg_user", JSON.stringify(userData));
    setToken(access_token);
    setUser(userData);
    return userData;
  };

  const logout = () => {
    localStorage.removeItem("sg_access_token");
    localStorage.removeItem("sg_refresh_token");
    localStorage.removeItem("sg_user");
    setToken(null);
    setUser(null);
  };

  const switchDemoUser = async (demoKey) => {
    const demo = OFFICIAL_ACCOUNTS[demoKey] || Object.values(OFFICIAL_ACCOUNTS).find((u) => u.email === demoKey);
    if (demo) {
      return await login(demo.email, demo.password);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.role || null,
        token,
        loading,
        login,
        register,
        logout,
        switchDemoUser,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

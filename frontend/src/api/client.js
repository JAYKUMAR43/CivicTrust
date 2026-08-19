import axios from "axios";

const API_BASE_URL = process.env.REACT_APP_API_URL || "http://127.0.0.1:8000";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor to attach JWT access token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("sg_access_token");
    if (token) {
      config.headers["Authorization"] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle token refresh on 401
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      const refreshToken = localStorage.getItem("sg_refresh_token");
      if (refreshToken) {
        try {
          const res = await axios.post(`${API_BASE_URL}/api/v1/auth/refresh`, {
            refresh_token: refreshToken,
          });
          const { access_token, refresh_token: newRefresh } = res.data;
          localStorage.setItem("sg_access_token", access_token);
          if (newRefresh) localStorage.setItem("sg_refresh_token", newRefresh);
          originalRequest.headers["Authorization"] = `Bearer ${access_token}`;
          return api(originalRequest);
        } catch (refreshErr) {
          localStorage.removeItem("sg_access_token");
          localStorage.removeItem("sg_refresh_token");
          localStorage.removeItem("sg_user");
          window.location.href = "/";
        }
      }
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  login: (email, password) => api.post("/api/v1/auth/login", { email, password }),
  register: (data) => api.post("/api/v1/auth/register", data),
  getMe: () => api.get("/api/v1/auth/me"),
};

export const citizenAPI = {
  getDistricts: () => api.get("/api/v1/districts"),
  getProjects: (params) => api.get("/api/v1/projects", { params }),
  getProjectDetail: (id) => api.get(`/api/v1/projects/${id}`),
  getFundLog: (projectId) => api.get(`/api/v1/projects/${projectId}/fund-log`),
  submitComplaint: (formData) =>
    api.post("/api/v1/complaints", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  trackComplaint: (trackingId) => api.get(`/api/v1/complaints/track/${encodeURIComponent(trackingId.trim())}`),
};

export const officerAPI = {
  getAssignedComplaints: (params) => api.get("/api/v1/complaints/assigned", { params }),
  updateComplaintStatus: (id, formData) =>
    api.patch(`/api/v1/complaints/${id}/status`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  logProgress: (projectId, formData) =>
    api.post(`/api/v1/projects/${projectId}/progress-log`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  getStats: () => api.get("/api/v1/officer/stats"),
  createProject: (data) => api.post("/api/v1/projects", data),
};

export const adminAPI = {
  getDistrictsOverview: () => api.get("/api/v1/admin/districts"),
  getOverviewBriefing: () => api.get("/api/v1/admin/overview/briefing"),
  getAtRiskProjects: (limit = 5) => api.get("/api/v1/admin/projects/at-risk", { params: { limit } }),
  getDistrictInsight: (districtId, forceRefresh = false) =>
    api.get(`/api/v1/admin/districts/${districtId}/insight`, {
      params: { force_refresh: forceRefresh },
    }),
  getOfficersPerformance: (params) =>
    api.get("/api/v1/admin/officers", {
      params: typeof params === "object" ? params : { district_id: params },
    }),
  getAnomalies: (params) => api.get("/api/v1/admin/anomalies", { params }),
  resolveAnomaly: (id) => api.patch(`/api/v1/admin/anomalies/${id}/resolve`),
  getProjectAuditTrail: (id) => api.get(`/api/v1/admin/projects/${id}/audit-trail`),
  getProjectRiskForecast: (projectId) =>
    api.get(`/api/v1/admin/projects/${projectId}/risk-forecast`),
  runAnomalyScan: () => api.post("/api/v1/admin/run-anomaly-scan"),
};

export const chatAPI = {
  sendMessage: (message, role, context = {}) =>
    api.post("/api/v1/chat", { message, role, context }),
};

export default api;

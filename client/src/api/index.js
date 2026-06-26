import axios from "axios";

const api = axios.create({ baseURL: "/api" });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("spvs_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res.data,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem("spvs_token");
      window.location.href = "/login";
    }
    return Promise.reject(err.response?.data?.error || { message: err.message });
  }
);

export const authAPI = {
  register: (data) => api.post("/auth/register", data),
  login: (data) => api.post("/auth/login", data),
  me: () => api.get("/auth/me"),
  updateMe: (data) => api.patch("/auth/me", data),
};

export const projectsAPI = {
  list: (params) => api.get("/projects", { params }),
  create: (data) => api.post("/projects", data),
  get: (id) => api.get(`/projects/${id}`),
  update: (id, data) => api.patch(`/projects/${id}`, data),
  submit: (id) => api.post(`/projects/${id}/submit`),
  delete: (id) => api.delete(`/projects/${id}`),
};

export const verificationsAPI = {
  list: (params) => api.get("/verifications", { params }),
  get: (id) => api.get(`/verifications/${id}`),
  decide: (id, data) => api.patch(`/verifications/${id}/decide`, data),
  startReview: (id) => api.patch(`/verifications/${id}/start-review`),
};

export const certificatesAPI = {
  list: (params) => api.get("/certificates", { params }),
  create: (data) => api.post("/certificates", data),
  verify: (id, data) => api.patch(`/certificates/${id}/verify`, data),
  delete: (id) => api.delete(`/certificates/${id}`),
};

export const notificationsAPI = {
  list: (params) => api.get("/notifications", { params }),
  markRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.patch("/notifications/read-all"),
};

export const auditAPI = {
  list: (params) => api.get("/audit", { params }),
};

export const appealsAPI = {
  list: () => api.get("/appeals"),
  create: (data) => api.post("/appeals", data),
  resolve: (id, data) => api.patch(`/appeals/${id}/resolve`, data),
};

export const usersAPI = {
  list: (params) => api.get("/users", { params }),
  create: (data) => api.post("/users", data),
  setStatus: (id, status) => api.patch(`/users/${id}/status`, { status }),
  getProfile: (id) => api.get(`/users/${id}/profile`),
};

export const dashboardAPI = {
  get: () => api.get("/dashboard"),
};

export const aiAPI = {
  analyzeProject: (data) => api.post("/ai/analyze-project", data),
  reviewerAssist: (data) => api.post("/ai/reviewer-assist", data),
  improveDescription: (data) => api.post("/ai/improve-description", data),
};

export default api;

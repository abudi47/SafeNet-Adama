import axios from 'axios';
import { requestCache } from './requestCache';

/**
 * Backend mounts routes under `/api` (e.g. `/api/auth/login`).
 * Accepts `https://host` or `https://host/api` in VITE_API_URL so production
 * still works if the trailing `/api` was omitted in Vercel/Render env.
 */
function resolveApiBase(): string {
  const raw = import.meta.env.VITE_API_URL?.trim().replace(/\/$/, '') ?? '';
  if (!raw) return '/api';
  if (raw.startsWith('/')) return raw.endsWith('/api') ? raw : `${raw}/api`;
  return raw.endsWith('/api') ? raw : `${raw}/api`;
}

const API_BASE = resolveApiBase();

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('safenet_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('safenet_token');
      localStorage.removeItem('safenet_user');
      // Invalidate all cached requests on auth failure
      requestCache.clear();
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;

// PERFORMANCE: Helper to create cached API calls
const createCachedRequest = <T>(
  key: string,
  fetcher: () => Promise<T>,
  ttl?: number
) => {
  return requestCache.fetch(key, fetcher, { ttl, deduplicate: true });
};

// Auth API
export const authAPI = {
  login: (badgeNumber: string, password: string) =>
    api.post('/auth/login', { badgeNumber, password }),
  getMe: () => api.get('/auth/me'),
  changePassword: (currentPassword: string, newPassword: string) =>
    api.post('/auth/change-password', { currentPassword, newPassword }),
  forgotPassword: (email: string) =>
    api.post('/auth/forgot-password', { email }),
  resetPassword: (token: string, newPassword: string) =>
    api.put(`/auth/reset-password/${token}`, { newPassword }),
  refreshToken: (refreshToken: string) =>
    api.post('/auth/refresh-token', { refreshToken }),
  logout: () => api.post('/auth/logout'),
  uploadAvatar: (formData: FormData) =>
    api.patch('/auth/avatar', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
};

// Cases API
export const casesAPI = {
  list: (params?: Record<string, any>) => api.get('/cases', { params }),
  getById: (id: string) => api.get(`/cases/${id}`),
  create: (data: any) => api.post('/cases', data),
  update: (id: string, data: any) => api.put(`/cases/${id}`, data),
  updateStatus: (id: string, status: string, reason?: string) =>
    api.put(`/cases/${id}/status`, { status, reason }),
  assign: (id: string, officerIds: string[], notes?: string) =>
    api.put(`/cases/${id}/assign`, { officerIds, notes }),
  addNote: (id: string, text: string, type?: string) =>
    api.post(`/cases/${id}/notes`, { text, type }),
  linkSuspects: (id: string, suspectIds: string[]) =>
    api.put(`/cases/${id}/suspects`, { suspectIds }),
  getTimeline: (id: string) => api.get(`/cases/${id}/timeline`),
  getStats: (params?: Record<string, any>) => api.get('/cases/stats', { params }),
  remove: (id: string, reason?: string) => api.delete(`/cases/${id}`, { data: reason ? { reason } : {} }),
  downloadClosureReport: (id: string) =>
    api.get(`/cases/${id}/closure-report`, { responseType: 'blob' }),

  // National ID Service — citizen search & case-person links
  citizenSearch: (q: string) =>
    api.get('/cases/citizen-search', { params: { q } }),
  getPersonLinks: (caseId: string, params?: Record<string, any>) =>
    api.get(`/cases/${caseId}/persons`, { params }),
  linkPerson: (caseId: string, data: {
    citizenFaydaId?: string;
    citizenFnNumber?: string;
    relationshipType: string;
    customRole?: string;
    notes?: string;
    evidenceReferences?: string[];
    suspectPriority?: string;
  }) => api.post(`/cases/${caseId}/persons`, data),
  updatePersonLink: (caseId: string, linkId: string, data: any) =>
    api.put(`/cases/${caseId}/persons/${linkId}`, data),
  updateSuspectClassification: (caseId: string, linkId: string, data: {
    suspectPriority?: string;
    suspectStatus?: string;
    notes?: string;
  }) => api.put(`/cases/${caseId}/persons/${linkId}/suspect`, data),
  removePersonLink: (caseId: string, linkId: string) =>
    api.delete(`/cases/${caseId}/persons/${linkId}`),
  createPersonLinkDraft: (caseId: string, linkId: string, data: any) =>
    api.post(`/cases/${caseId}/persons/${linkId}/draft`, data),
  uploadSuspectMugshot: (caseId: string, linkId: string, formData: FormData) =>
    api.put(`/cases/${caseId}/persons/${linkId}/mugshot`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  removeSuspectMugshot: (caseId: string, linkId: string) =>
    api.delete(`/cases/${caseId}/persons/${linkId}/mugshot`),
};

// Criminal Record Drafts API
export const criminalRecordDraftsAPI = {
  list: (params?: Record<string, any>) => api.get('/criminal-record-drafts', { params }),
  getById: (id: string) => api.get(`/criminal-record-drafts/${id}`),
  approve: (id: string, notes?: string) =>
    api.put(`/criminal-record-drafts/${id}/approve`, { notes }),
  reject: (id: string, rejectionReason: string) =>
    api.put(`/criminal-record-drafts/${id}/reject`, { rejectionReason }),
};

// Evidence API
export const evidenceAPI = {
  list: (params?: Record<string, any>) => api.get('/evidence', { params }),
  getById: (id: string) => api.get(`/evidence/${id}`),
  scanQR: (qrCode: string) => api.get(`/evidence/scan/${qrCode}`),
  create: (formData: FormData) =>
    api.post('/evidence', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  transfer: (id: string, data: any) => api.post(`/evidence/${id}/transfer`, data),
  updateStatus: (id: string, status: string) =>
    api.put(`/evidence/${id}/status`, { status }),
};

// Alerts API
export const alertsAPI = {
  list: (params?: Record<string, any>) => api.get('/alerts', { params }),
  getActive: (params?: Record<string, any>) => api.get('/alerts/active', { params }),
  getById: (id: string) => api.get(`/alerts/${id}`),
  create: (data: any) => api.post('/alerts', data),
  acknowledge: (id: string) => api.put(`/alerts/${id}/acknowledge`),
  resolve: (id: string) => api.put(`/alerts/${id}/resolve`),
  remove: (id: string) => api.delete(`/alerts/${id}`),
};

// Patrols API
export const patrolsAPI = {
  list: (params?: Record<string, any>) => api.get('/patrols', { params }),
  getActive: () => api.get('/patrols/active'),
  getById: (id: string) => api.get(`/patrols/${id}`),
  start: (data?: any) => api.post('/patrols/start', data),
  updateLocation: (id: string, lat: number, lng: number) =>
    api.put(`/patrols/${id}/location`, { lat, lng }),
  end: (id: string) => api.put(`/patrols/${id}/end`),
};

// Users API
export const usersAPI = {
  list: (params?: Record<string, any>) => api.get('/users', { params }),
  getById: (id: string) => api.get(`/users/${id}`),
  update: (id: string, data: any) => api.put(`/users/${id}`, data),
  deactivate: (id: string) => api.delete(`/users/${id}`),
  register: (data: any) => api.post('/auth/register', data),
};

// Stations API
export const stationsAPI = {
  list: () => api.get('/stations'),
  getById: (id: string) => api.get(`/stations/${id}`),
  create: (data: any) => api.post('/stations', data),
  update: (id: string, data: any) => api.put(`/stations/${id}`, data),
  getOfficers: (id: string) => api.get(`/stations/${id}/officers`),
  getStats: (id: string) => api.get(`/stations/${id}/stats`),
  remove: (id: string) => api.delete(`/stations/${id}`),
};

// Criminal Records API
export const criminalRecordsAPI = {
  list: (params?: Record<string, any>) => api.get('/criminal-records', { params }),
  getById: (id: string) => api.get(`/criminal-records/${id}`),
  lookup: (nationalId: string) => api.get(`/criminal-records/lookup/${nationalId}`),
  create: (data: any) => {
    if (data instanceof FormData) {
      return api.post('/criminal-records', data, { headers: { 'Content-Type': 'multipart/form-data' } })
    }
    return api.post('/criminal-records', data)
  },
  update: (id: string, data: any) => {
    if (data instanceof FormData) {
      return api.put(`/criminal-records/${id}`, data, { headers: { 'Content-Type': 'multipart/form-data' } })
    }
    return api.put(`/criminal-records/${id}`, data)
  },
  updateWantedStatus: (id: string, data: any) =>
    api.put(`/criminal-records/${id}/wanted-status`, data),
};

// Persons API
export const personsAPI = {
  list: (params?: Record<string, any>) => api.get('/persons', { params }),
  getById: (id: string) => api.get(`/persons/${id}`),
  lookup: (nationalId: string) => api.get(`/persons/lookup/${nationalId}`),
  create: (data: any) => {
    if (data instanceof FormData) {
      return api.post('/persons', data, { headers: { 'Content-Type': 'multipart/form-data' } })
    }
    return api.post('/persons', data)
  },
  update: (id: string, data: any) => {
    if (data instanceof FormData) {
      return api.put(`/persons/${id}`, data, { headers: { 'Content-Type': 'multipart/form-data' } })
    }
    return api.put(`/persons/${id}`, data)
  },
  remove: (id: string) => api.delete(`/persons/${id}`),
};

// Reports API
export const reportsAPI = {
  list: (params?: Record<string, any>) => api.get('/reports', { params }),
  getById: (id: string) => api.get(`/reports/${id}`),
  generate: (data: any) => api.post('/reports/generate', data),
  export: (id: string, format?: string) =>
    api.get(`/reports/${id}/export`, { params: { format }, responseType: format === 'csv' ? 'blob' : 'json' }),
  getDashboard: (params?: Record<string, any>) => api.get('/reports/dashboard', { params }),
};

// Hotspots API
export const hotspotsAPI = {
  list: (params?: Record<string, any>) => api.get('/hotspots', { params }),
  getById: (id: string) => api.get(`/hotspots/${id}`),
  predict: (data?: any) => api.post('/hotspots/predict', data),
  getModelStatus: () => api.get('/hotspots/model-status'),
  retrain: () => api.post('/hotspots/retrain'),
  getCrimeTrends: (months?: number) =>
    api.get('/hotspots/crime-trends', { params: { months } }),
};

// Audit Logs API
export const auditLogsAPI = {
  list: (params?: Record<string, any>) => api.get('/audit-logs', { params }),
  getById: (id: string) => api.get(`/audit-logs/${id}`),
  getByUser: (userId: string, params?: Record<string, any>) =>
    api.get(`/audit-logs/user/${userId}`, { params }),
};

// Fayda API
export const faydaAPI = {
  verify: (nationalId: string) =>
    api.get(`/fayda/verify/${encodeURIComponent(nationalId)}`),
  search: (name: string) => api.get('/fayda/search', { params: { name } }),
};

// Public API (no auth — uses API_BASE so it works in production too)
export const publicAPI = {
  submitReport: (data: any) => {
    if (data instanceof FormData) {
      return axios.post(`${API_BASE}/public/report`, data, { headers: { 'Content-Type': 'multipart/form-data' } })
    }
    return axios.post(`${API_BASE}/public/report`, data)
  },
  trackCase: (caseNumber: string) => axios.get(`${API_BASE}/public/track/${caseNumber}`),
  getWanted: (params?: Record<string, any>) => axios.get(`${API_BASE}/public/wanted`, { params }),
  getWantedById: (id: string) => axios.get(`${API_BASE}/public/wanted/${id}`),
  getMissing: (params?: Record<string, any>) => axios.get(`${API_BASE}/public/missing`, { params }),
  getMissingById: (id: string) => axios.get(`${API_BASE}/public/missing/${id}`),
  getHotspots: () => axios.get(`${API_BASE}/public/hotspots`),
  getStats: () => axios.get(`${API_BASE}/public/stats`),
  listStations: () => axios.get(`${API_BASE}/public/stations`),
  getNearestStation: (lng: number, lat: number) =>
    axios.get(`${API_BASE}/public/stations/nearest`, { params: { lng, lat } }),
};

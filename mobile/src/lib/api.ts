import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { Config } from '../constants/config';
import { secureStorage } from './secureStorage';
import type {
  Officer,
  LoginResponse,
  ApiResponse,
  Citizen,
  VerifyResponse,
  CriminalRecord,
  Alert,
  Case,
  CaseTimeline,
  CaseTimelineResponse,
  CasePersonLink,
  CriminalRecordDraft,
  EvidenceItem,
  DashboardData,
  CaseStats,
  PaginatedResult,
} from '../types';

// ─── Axios instance ───────────────────────────────────────────────────────────

const api = axios.create({
  baseURL: Config.API_URL,
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' },
});

// ─── Token refresh queue ──────────────────────────────────────────────────────

let isRefreshing = false;
let refreshQueue: Array<{
  resolve: (token: string) => void;
  reject: (err: unknown) => void;
}> = [];

function processQueue(error: unknown, token: string | null) {
  refreshQueue.forEach((p) => (token ? p.resolve(token) : p.reject(error)));
  refreshQueue = [];
}

// ─── Request interceptor — attach Bearer token ────────────────────────────────

api.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  const token = await secureStorage.getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ─── Response interceptor — handle 401 with silent token refresh ──────────────

type RetryConfig = InternalAxiosRequestConfig & { _retry?: boolean };

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as RetryConfig | undefined;
    if (!original || error.response?.status !== 401 || original._retry) {
      return Promise.reject(error);
    }

    if (isRefreshing) {
      return new Promise<string>((resolve, reject) => {
        refreshQueue.push({ resolve, reject });
      }).then((token) => {
        original.headers.Authorization = `Bearer ${token}`;
        return api(original);
      });
    }

    original._retry = true;
    isRefreshing = true;

    try {
      const refreshToken = await secureStorage.getRefreshToken();
      if (!refreshToken) throw new Error('no_refresh_token');

      const { data } = await axios.post<ApiResponse<{ token: string; refreshToken: string }>>(
        `${Config.API_URL}/auth/refresh-token`,
        { refreshToken },
      );

      const { token, refreshToken: newRefresh } = data.data;
      await secureStorage.setToken(token);
      await secureStorage.setRefreshToken(newRefresh);

      api.defaults.headers.common.Authorization = `Bearer ${token}`;
      processQueue(null, token);

      original.headers.Authorization = `Bearer ${token}`;
      return api(original);
    } catch (refreshErr) {
      processQueue(refreshErr, null);
      await secureStorage.clear();
      return Promise.reject(refreshErr);
    } finally {
      isRefreshing = false;
    }
  },
);

// ─── Auth ──────────────────────────────────────────────────────────────────────

export const authAPI = {
  login: async (badgeNumber: string, password: string): Promise<LoginResponse> => {
    const { data } = await api.post<ApiResponse<LoginResponse>>('/auth/login', {
      badgeNumber,
      password,
    });
    return data.data;
  },

  me: async (): Promise<Officer> => {
    const { data } = await api.get<ApiResponse<Officer>>('/auth/me');
    return data.data;
  },

  logout: async (): Promise<void> => {
    await api.post('/auth/logout');
  },

  changePassword: async (currentPassword: string, newPassword: string): Promise<void> => {
    await api.put('/auth/password', { currentPassword, newPassword });
  },

  registerFcmToken: async (fcmToken: string): Promise<void> => {
    await api.post('/auth/fcm-token', { fcmToken });
  },

  removeFcmToken: async (): Promise<void> => {
    await api.delete('/auth/fcm-token');
  },
};

// ─── Fayda / Citizen identity ──────────────────────────────────────────────────

export const faydaAPI = {
  verify: async (nationalId: string): Promise<VerifyResponse> => {
    const { data } = await api.get<ApiResponse<VerifyResponse>>(
      `/fayda/verify/${encodeURIComponent(nationalId)}`,
    );
    return data.data;
  },

  search: async (q: string): Promise<Citizen[]> => {
    const { data } = await api.get<ApiResponse<Citizen[]>>('/fayda/search', { params: { q } });
    return data.data ?? [];
  },
};

// ─── Criminal Records ─────────────────────────────────────────────────────────

export const criminalRecordsAPI = {
  list: async (params?: {
    search?: string;
    wantedStatus?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResult<CriminalRecord>> => {
    const { data } = await api.get('/criminal-records', { params });
    return { data: data.data ?? [], total: data.pagination?.total ?? 0, pagination: data.pagination };
  },

  lookup: async (nationalId: string): Promise<CriminalRecord | null> => {
    const { data } = await api.get(`/criminal-records/lookup/${encodeURIComponent(nationalId)}`);
    return data.data ?? null;
  },

  get: async (id: string): Promise<CriminalRecord> => {
    const { data } = await api.get<ApiResponse<CriminalRecord>>(`/criminal-records/${id}`);
    return data.data;
  },
};

// ─── Alerts ───────────────────────────────────────────────────────────────────

export const alertsAPI = {
  list: async (params?: { page?: number; limit?: number }): Promise<Alert[]> => {
    const { data } = await api.get('/alerts', { params });
    return data.data ?? [];
  },

  active: async (): Promise<Alert[]> => {
    const { data } = await api.get('/alerts/active');
    return data.data ?? [];
  },

  get: async (id: string): Promise<Alert> => {
    const { data } = await api.get<ApiResponse<Alert>>(`/alerts/${id}`);
    return data.data;
  },

  acknowledge: async (id: string): Promise<void> => {
    await api.put(`/alerts/${id}/acknowledge`);
  },
};

// ─── Cases ────────────────────────────────────────────────────────────────────

export const casesAPI = {
  list: async (params?: {
    page?: number;
    limit?: number;
    status?: string;
  }): Promise<PaginatedResult<Case>> => {
    const { data } = await api.get('/cases', { params });
    return { data: data.data ?? [], total: data.pagination?.total ?? 0, pagination: data.pagination };
  },

  get: async (id: string): Promise<Case> => {
    const { data } = await api.get<ApiResponse<Case>>(`/cases/${id}`);
    return data.data;
  },

  getTimeline: async (id: string): Promise<CaseTimeline[]> => {
    const { data } = await api.get<ApiResponse<CaseTimelineResponse>>(`/cases/${id}/timeline`);
    return data.data?.timeline ?? [];
  },

  addNote: async (id: string, text: string, type = 'general'): Promise<void> => {
    await api.post(`/cases/${id}/notes`, { text, type });
  },

  citizenSearch: async (q: string): Promise<Citizen[]> => {
    const { data } = await api.get('/cases/citizen-search', { params: { q } });
    return data.data ?? [];
  },

  updateStatus: async (id: string, status: string, reason?: string): Promise<Case> => {
    const { data } = await api.put<ApiResponse<Case>>(`/cases/${id}/status`, { status, reason });
    return data.data;
  },

  getPersonLinks: async (caseId: string, relationshipType?: string): Promise<CasePersonLink[]> => {
    const { data } = await api.get(`/cases/${caseId}/persons`, {
      params: relationshipType ? { relationshipType } : undefined,
    });
    return data.data ?? [];
  },

  linkPerson: async (
    caseId: string,
    payload: {
      citizenFaydaId?: string;
      citizenFnNumber?: string;
      relationshipType: string;
      notes?: string;
      suspectPriority?: string;
    },
  ) => {
    const { data } = await api.post(`/cases/${caseId}/persons`, payload);
    return data.data;
  },

  updateSuspectClassification: async (
    caseId: string,
    linkId: string,
    payload: { suspectPriority?: string; suspectStatus?: string; notes?: string },
  ) => {
    const { data } = await api.put(`/cases/${caseId}/persons/${linkId}/suspect`, payload);
    return data.data;
  },

  updatePersonLink: async (
    caseId: string,
    linkId: string,
    payload: { notes?: string; evidenceReferences?: string[]; customRole?: string },
  ) => {
    const { data } = await api.put(`/cases/${caseId}/persons/${linkId}`, payload);
    return data.data;
  },

  createPersonLinkDraft: async (
    caseId: string,
    linkId: string,
    payload: {
      charges?: string[];
      crimeTypes?: string[];
      evidenceSummary?: string;
      notes?: string;
    },
  ) => {
    const { data } = await api.post(`/cases/${caseId}/persons/${linkId}/draft`, payload);
    return data.data;
  },

  removePersonLink: async (caseId: string, linkId: string): Promise<void> => {
    await api.delete(`/cases/${caseId}/persons/${linkId}`);
  },

  getStats: async (): Promise<CaseStats> => {
    const { data } = await api.get('/cases/stats');
    const raw = data.data ?? {};
    const byStatus: Record<string, number> = raw.byStatus ?? {};
    const open =
      (byStatus.assigned ?? 0) +
      (byStatus.investigating ?? 0) +
      (byStatus.under_review ?? 0) +
      (byStatus.registered ?? 0);
    return {
      total: raw.total,
      open,
      pending: byStatus.pending,
      underInvestigation: byStatus.investigating,
      closed: byStatus.closed,
      byStatus,
      byCrimeType: raw.byCrimeType ?? {},
    };
  },
};

// ─── Evidence ─────────────────────────────────────────────────────────────────

export const evidenceAPI = {
  list: async (params?: { caseId?: string; page?: number; limit?: number }) => {
    const { data } = await api.get('/evidence', { params });
    return { data: data.data ?? [], total: data.pagination?.total ?? 0 };
  },

  get: async (id: string): Promise<EvidenceItem> => {
    const { data } = await api.get<ApiResponse<EvidenceItem>>(`/evidence/${id}`);
    return data.data;
  },

  create: async (formData: FormData) => {
    const { data } = await api.post('/evidence', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data.data;
  },
};

// ─── Criminal record drafts ───────────────────────────────────────────────────

export const criminalRecordDraftsAPI = {
  list: async (params?: { caseId?: string; limit?: number }): Promise<CriminalRecordDraft[]> => {
    const { data } = await api.get('/criminal-record-drafts', { params });
    return data.data ?? [];
  },
};

// ─── Dashboard / Reports ──────────────────────────────────────────────────────

export const reportsAPI = {
  dashboard: async (): Promise<DashboardData> => {
    const { data } = await api.get('/reports/dashboard');
    return data.data ?? {};
  },
};

// ─── Pending actions ──────────────────────────────────────────────────────────

export const actionsAPI = {
  list: async (): Promise<unknown[]> => {
    const { data } = await api.get('/pending-actions');
    return data.data ?? [];
  },
};

export default api;

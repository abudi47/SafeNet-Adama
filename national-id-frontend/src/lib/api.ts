import axios from 'axios';
import type {
  ApiListResponse,
  ApiResponse,
  Citizen,
  CitizenInput,
  CitizenUpdateInput,
  QrData,
} from '@/types';
import { defaultApiBaseUrl, loadConfig } from '@/lib/storage';

export const api = axios.create({
  baseURL: defaultApiBaseUrl(),
  timeout: 20_000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const cfg = loadConfig();
  if (cfg?.apiKey) {
    config.headers['X-API-Key'] = cfg.apiKey;
  }
  if (cfg?.apiBaseUrl) {
    config.baseURL = cfg.apiBaseUrl;
  }
  return config;
});

export const citizensAPI = {
  list: async (params?: {
    page?: number;
    limit?: number;
    status?: string;
    q?: string;
    gender?: string;
    region?: string;
  }) => {
    const { data } = await api.get<ApiListResponse<Citizen>>('/citizens', { params });
    return { citizens: data.data ?? [], pagination: data.pagination };
  },

  getById: async (id: string) => {
    const { data } = await api.get<ApiResponse<Citizen>>(`/citizens/${id}`);
    return data.data;
  },

  create: async (payload: CitizenInput) => {
    const { data } = await api.post<ApiResponse<Citizen>>('/citizens', payload);
    return data.data;
  },

  update: async (id: string, payload: CitizenUpdateInput) => {
    const { data } = await api.put<ApiResponse<Citizen>>(`/citizens/${id}`, payload);
    return data.data;
  },

  remove: async (id: string) => {
    await api.delete(`/citizens/${id}`);
  },

  getQr: async (faydaId: string) => {
    const { data } = await api.get<ApiResponse<QrData>>(
      `/citizens/fayda/${encodeURIComponent(faydaId)}/qr`,
      { params: { format: 'json' } },
    );
    return data.data;
  },

  verify: async (payload: { faydaId?: string; fnNumber?: string }) => {
    const { data } = await api.post('/verify', payload);
    return data.data;
  },
};

export async function pingService(): Promise<boolean> {
  try {
    const base = loadConfig()?.apiBaseUrl?.replace(/\/api\/?$/, '') || '';
    const healthUrl = base ? `${base}/health` : '/health';
    const res = await axios.get(healthUrl, { timeout: 8000 });
    return res.data?.status === 'ok';
  } catch {
    return false;
  }
}

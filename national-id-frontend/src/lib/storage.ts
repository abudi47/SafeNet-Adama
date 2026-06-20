import type { AppConfig } from '@/types';

const STORAGE_KEY = 'nid_frontend_config';

export function loadConfig(): AppConfig | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AppConfig;
    if (!parsed.apiKey?.trim()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveConfig(config: AppConfig) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
}

export function clearConfig() {
  localStorage.removeItem(STORAGE_KEY);
}

export function defaultApiBaseUrl(): string {
  return import.meta.env.VITE_NID_API_URL?.trim() || '/api';
}

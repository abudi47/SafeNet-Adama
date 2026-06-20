import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { AppConfig } from '@/types';
import { clearConfig, defaultApiBaseUrl, loadConfig, saveConfig } from '@/lib/storage';

interface ConfigContextValue {
  config: AppConfig | null;
  isReady: boolean;
  setConfig: (cfg: AppConfig) => void;
  logout: () => void;
}

const ConfigContext = createContext<ConfigContextValue | null>(null);

export function ConfigProvider({ children }: { children: ReactNode }) {
  const [config, setConfigState] = useState<AppConfig | null>(() => loadConfig());
  const [isReady] = useState(true);

  const setConfig = useCallback((cfg: AppConfig) => {
    saveConfig(cfg);
    setConfigState(cfg);
  }, []);

  const logout = useCallback(() => {
    clearConfig();
    setConfigState(null);
  }, []);

  const value = useMemo(
    () => ({ config, isReady, setConfig, logout }),
    [config, isReady, setConfig, logout],
  );

  return <ConfigContext.Provider value={value}>{children}</ConfigContext.Provider>;
}

export function useConfig() {
  const ctx = useContext(ConfigContext);
  if (!ctx) throw new Error('useConfig must be used within ConfigProvider');
  return ctx;
}

export function defaultConfig(): AppConfig {
  return { apiBaseUrl: defaultApiBaseUrl(), apiKey: '' };
}

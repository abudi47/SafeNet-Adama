import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { authAPI } from '../lib/api';
import { secureStorage } from '../lib/secureStorage';
import { connectSocket, disconnectSocket } from '../lib/socket';
import { queryClient } from '../lib/queryClient';
import { Config } from '../constants/config';
import type { Officer } from '../types';

// ─── Context shape ────────────────────────────────────────────────────────────

interface AuthContextValue {
  user: Officer | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (badgeNumber: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// ─── Provider ─────────────────────────────────────────────────────────────────

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Officer | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const appState = useRef<AppStateStatus>(AppState.currentState);
  const inactivityTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Inactivity auto-logout ──────────────────────────────────────────────────

  const clearTimer = useCallback(() => {
    if (inactivityTimer.current) {
      clearTimeout(inactivityTimer.current);
      inactivityTimer.current = null;
    }
  }, []);

  const logout = useCallback(async () => {
    clearTimer();
    try {
      await authAPI.logout();
    } catch {
      // ignore — server-side logout failure shouldn't block local logout
    }
    await secureStorage.clear();
    disconnectSocket();
    queryClient.clear();
    setUser(null);
  }, [clearTimer]);

  const resetTimer = useCallback(() => {
    clearTimer();
    inactivityTimer.current = setTimeout(logout, Config.INACTIVITY_TIMEOUT_MS);
  }, [clearTimer, logout]);

  // Reset timer when app returns to foreground
  useEffect(() => {
    const sub = AppState.addEventListener('change', (next: AppStateStatus) => {
      if (appState.current.match(/inactive|background/) && next === 'active') {
        resetTimer();
      }
      appState.current = next;
    });
    return () => sub.remove();
  }, [resetTimer]);

  // Start/stop timer with user session
  useEffect(() => {
    if (user) {
      resetTimer();
      connectSocket().catch(() => {});
    } else {
      clearTimer();
    }
    return clearTimer;
  }, [user, resetTimer, clearTimer]);

  // ── Bootstrap: restore session on app launch ────────────────────────────────

  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      try {
        const token = await secureStorage.getToken();
        if (!token) return;

        // Optimistically set cached user while we verify
        const cached = await secureStorage.getUser();
        if (cached && !cancelled) setUser(cached);

        // Verify token and get fresh profile
        const fresh = await authAPI.me();
        if (!cancelled) {
          setUser(fresh);
          await secureStorage.setUser(fresh);
        }
      } catch {
        await secureStorage.clear();
        if (!cancelled) setUser(null);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    bootstrap();
    return () => { cancelled = true; };
  }, []);

  // ── Actions ─────────────────────────────────────────────────────────────────

  const login = useCallback(async (badgeNumber: string, password: string) => {
    const normalized = badgeNumber.trim().toUpperCase();
    const { token, refreshToken, user: userData } = await authAPI.login(normalized, password);
    await secureStorage.setToken(token);
    await secureStorage.setRefreshToken(refreshToken);
    await secureStorage.setUser(userData);
    if (await secureStorage.getBiometricEnabled()) {
      await secureStorage.setBiometricCredentials(normalized, password);
    }
    setUser(userData);
  }, []);

  const refreshUser = useCallback(async () => {
    const fresh = await authAPI.me();
    setUser(fresh);
    await secureStorage.setUser(fresh);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        login,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within <AuthProvider>');
  return ctx;
}

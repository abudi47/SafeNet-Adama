import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { authAPI } from '@/lib/api';
import { connectSocket, disconnectSocket } from '@/lib/socket';
import type { User } from '@/types';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (badgeNumber: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('safenet_token'));
  const [isLoading, setIsLoading] = useState(true);

  const loadUser = useCallback(async () => {
    const storedToken = localStorage.getItem('safenet_token');
    if (!storedToken) {
      setIsLoading(false);
      return;
    }
    try {
      const { data } = await authAPI.getMe();
      const u = data.data as User & { station?: User['stationId'] };
      setUser({ ...u, stationId: u.stationId ?? u.station } as User);
      setToken(storedToken);
      connectSocket(storedToken);
    } catch {
      localStorage.removeItem('safenet_token');
      localStorage.removeItem('safenet_refresh_token');
      setToken(null);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const login = async (badgeNumber: string, password: string) => {
    const { data } = await authAPI.login(badgeNumber, password);
    const { token: newToken, refreshToken, user: rawUser } = data.data;
    const raw = rawUser as User & { station?: User["stationId"] };
    const userData = { ...raw, stationId: raw.stationId ?? raw.station } as User;
    localStorage.setItem('safenet_token', newToken);
    localStorage.setItem('safenet_refresh_token', refreshToken);
    setToken(newToken);
    setUser(userData);
    connectSocket(newToken);
  };

  const logout = async () => {
    try {
      await authAPI.logout();
    } catch { /* ignore */ }
    localStorage.removeItem('safenet_token');
    localStorage.removeItem('safenet_refresh_token');
    disconnectSocket();
    setToken(null);
    setUser(null);
  };

  const updateUser = (updatedUser: User) => {
    setUser(updatedUser);
  };

  return (
    <AuthContext.Provider value={{ user, token, isLoading, isAuthenticated: !!user, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

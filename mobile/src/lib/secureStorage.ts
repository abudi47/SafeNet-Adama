import * as SecureStore from 'expo-secure-store';
import { Config } from '../constants/config';
import { Officer } from '../types';

async function get(key: string): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    return null;
  }
}

async function set(key: string, value: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(key, value);
  } catch {
    // SecureStore unavailable (simulator/web) — silently ignore
  }
}

async function remove(key: string): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(key);
  } catch {
    // ignore
  }
}

export const secureStorage = {
  getToken: () => get(Config.TOKEN_KEY),
  setToken: (token: string) => set(Config.TOKEN_KEY, token),

  getRefreshToken: () => get(Config.REFRESH_TOKEN_KEY),
  setRefreshToken: (token: string) => set(Config.REFRESH_TOKEN_KEY, token),

  getUser: async (): Promise<Officer | null> => {
    const raw = await get(Config.USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as Officer;
    } catch {
      return null;
    }
  },
  setUser: (user: Officer) => set(Config.USER_KEY, JSON.stringify(user)),

  getBiometricEnabled: async (): Promise<boolean> => {
    const raw = await get(Config.BIOMETRIC_ENABLED_KEY);
    return raw === 'true';
  },
  setBiometricEnabled: (enabled: boolean) =>
    set(Config.BIOMETRIC_ENABLED_KEY, enabled ? 'true' : 'false'),

  getBiometricCredentials: async (): Promise<{ badgeNumber: string; password: string } | null> => {
    const badgeNumber = await get(Config.BIOMETRIC_BADGE_KEY);
    const password = await get(Config.BIOMETRIC_PASSWORD_KEY);
    if (!badgeNumber || !password) return null;
    return { badgeNumber, password };
  },

  setBiometricCredentials: async (badgeNumber: string, password: string) => {
    await set(Config.BIOMETRIC_BADGE_KEY, badgeNumber.trim().toUpperCase());
    await set(Config.BIOMETRIC_PASSWORD_KEY, password);
  },

  clearBiometricCredentials: async () => {
    await Promise.all([
      remove(Config.BIOMETRIC_BADGE_KEY),
      remove(Config.BIOMETRIC_PASSWORD_KEY),
    ]);
  },

  clear: async (): Promise<void> => {
    await Promise.all([
      remove(Config.TOKEN_KEY),
      remove(Config.REFRESH_TOKEN_KEY),
      remove(Config.USER_KEY),
      // Keep biometric prefs + credentials for next sign-in
    ]);
  },
};

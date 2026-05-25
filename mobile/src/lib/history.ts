import AsyncStorage from '@react-native-async-storage/async-storage';
import { Config } from '../constants/config';
import { SearchHistoryEntry } from '../types';

async function load(): Promise<SearchHistoryEntry[]> {
  try {
    const raw = await AsyncStorage.getItem(Config.HISTORY_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as SearchHistoryEntry[];
  } catch {
    return [];
  }
}

async function save(entries: SearchHistoryEntry[]): Promise<void> {
  try {
    await AsyncStorage.setItem(Config.HISTORY_KEY, JSON.stringify(entries));
  } catch {
    // ignore write failures
  }
}

export const searchHistory = {
  getAll: load,

  add: async (entry: Omit<SearchHistoryEntry, 'id' | 'timestamp'>): Promise<void> => {
    const entries = await load();
    const newEntry: SearchHistoryEntry = {
      ...entry,
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      timestamp: new Date().toISOString(),
    };
    // Remove duplicate queries
    const deduped = entries.filter((e) => e.query !== entry.query);
    const updated = [newEntry, ...deduped].slice(0, Config.HISTORY_MAX);
    await save(updated);
  },

  remove: async (id: string): Promise<void> => {
    const entries = await load();
    await save(entries.filter((e) => e.id !== id));
  },

  clear: async (): Promise<void> => {
    await AsyncStorage.removeItem(Config.HISTORY_KEY);
  },
};

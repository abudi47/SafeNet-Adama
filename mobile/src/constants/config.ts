import Constants from 'expo-constants';

const extra = (Constants.expoConfig?.extra ?? {}) as Record<string, string>;

// Use your PC's LAN IP in app.json → extra.apiUrl (not localhost) when testing on a physical device.
export const Config = {
  API_URL: extra.apiUrl ?? 'https://safenet-adama.onrender.com/api',
  SOCKET_URL: extra.socketUrl ?? 'https://safenet-adama.onrender.com',

  // SecureStore keys
  TOKEN_KEY: 'safenet_access_token',
  REFRESH_TOKEN_KEY: 'safenet_refresh_token',
  USER_KEY: 'safenet_user_data',
  BIOMETRIC_ENABLED_KEY: 'safenet_biometric_enabled',
  BIOMETRIC_BADGE_KEY: 'safenet_biometric_badge',
  BIOMETRIC_PASSWORD_KEY: 'safenet_biometric_password',

  // AsyncStorage keys
  HISTORY_KEY: 'safenet_search_history',
  HISTORY_MAX: 50,

  // Session
  INACTIVITY_TIMEOUT_MS: 30 * 60 * 1000, // 30 minutes

  // Search
  SEARCH_DEBOUNCE_MS: 500,
  SEARCH_MIN_CHARS: 2,
} as const;

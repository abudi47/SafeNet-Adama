import axios from 'axios';
import { Config } from '../constants/config';

/**
 * Turn axios / network errors into messages officers can act on.
 */
export function getApiErrorMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err)) {
    if (err.response?.data?.message && typeof err.response.data.message === 'string') {
      return err.response.data.message;
    }
    if (err.code === 'ECONNABORTED') {
      return `Request timed out. Check that the API is running at ${Config.API_URL}`;
    }
    if (!err.response) {
      return `Cannot reach the server at ${Config.API_URL}. Use your PC's LAN IP in app.json (not localhost), ensure the backend is running, and that the phone is on the same Wi‑Fi.`;
    }
    if (err.response.status === 401) {
      return 'Invalid badge number or password.';
    }
    if (err.response.status === 429) {
      return 'Too many login attempts. Wait a few minutes and try again.';
    }
  }
  return fallback;
}

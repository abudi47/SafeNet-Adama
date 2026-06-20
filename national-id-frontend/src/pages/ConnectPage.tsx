import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, Loader2, Server } from 'lucide-react';
import { useConfig } from '@/context/ConfigContext';
import { pingService } from '@/lib/api';
import { defaultApiBaseUrl } from '@/lib/storage';

export default function ConnectPage() {
  const { config, setConfig } = useConfig();
  const navigate = useNavigate();
  const [apiBaseUrl, setApiBaseUrl] = useState(config?.apiBaseUrl ?? defaultApiBaseUrl());
  const [apiKey, setApiKey] = useState(config?.apiKey ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<boolean | null>(null);

  useEffect(() => {
    if (config) navigate('/', { replace: true });
  }, [config, navigate]);

  async function handleConnect(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    setOk(null);
    try {
      const cfg = { apiBaseUrl: apiBaseUrl.trim() || defaultApiBaseUrl(), apiKey: apiKey.trim() };
      if (!cfg.apiKey) {
        setError('API key is required.');
        return;
      }
      setConfig(cfg);
      const healthy = await pingService();
      if (!healthy) {
        setError('Could not reach the service. Check URL, CORS, and that national-id-service is running.');
        setOk(false);
        return;
      }
      setOk(true);
      navigate('/');
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        'Connection failed. Check API key and service URL.';
      setError(msg);
      setOk(false);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto mt-16">
      <div className="bg-white rounded-2xl border border-[var(--border)] shadow-sm p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-xl bg-[var(--brand)] text-white flex items-center justify-center">
            <Server className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold">Connect to service</h2>
            <p className="text-sm text-[var(--muted)]">Enter your National ID Service API key</p>
          </div>
        </div>

        <form onSubmit={handleConnect} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">API base URL</label>
            <input
              className="w-full rounded-lg border border-[var(--border)] px-3 py-2 text-sm"
              value={apiBaseUrl}
              onChange={(e) => setApiBaseUrl(e.target.value)}
              placeholder="/api or https://host:6010/api"
            />
            <p className="text-xs text-[var(--muted)] mt-1">
              Dev default: <code className="bg-slate-100 px-1 rounded">/api</code> (Vite proxy → port 6010)
            </p>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1 flex items-center gap-1">
              <KeyRound className="w-4 h-4" /> API key
            </label>
            <input
              type="password"
              className="w-full rounded-lg border border-[var(--border)] px-3 py-2 text-sm font-mono"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Same as API_KEY in national-id-service/.env"
              required
            />
          </div>

          {error && (
            <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </div>
          )}
          {ok && (
            <div className="text-sm text-green-700 bg-green-50 border border-green-200 rounded-lg px-3 py-2">
              Connected successfully.
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-[var(--accent)] hover:bg-blue-600 text-white font-semibold rounded-lg py-2.5 transition disabled:opacity-60"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            Connect
          </button>
        </form>

        <p className="text-xs text-[var(--muted)] mt-6 leading-relaxed">
          Add <code className="bg-slate-100 px-1 rounded">http://localhost:3002</code> to{' '}
          <code className="bg-slate-100 px-1 rounded">CORS_ORIGIN</code> in national-id-service/.env
          when not using the Vite proxy.
        </p>
      </div>
    </div>
  );
}

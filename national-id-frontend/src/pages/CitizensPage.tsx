import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Loader2, QrCode, Search, UserPlus } from 'lucide-react';
import { citizensAPI } from '@/lib/api';
import type { Citizen, VerificationStatus } from '@/types';
import StatusBadge from '@/components/StatusBadge';

export default function CitizensPage() {
  const [citizens, setCitizens] = useState<Citizen[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [status, setStatus] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await citizensAPI.list({
        page,
        limit: 15,
        q: q || undefined,
        status: status || undefined,
      });
      setCitizens(res.citizens);
      setPages(res.pagination?.pages ?? 1);
      setTotal(res.pagination?.total ?? res.citizens.length);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        'Failed to load citizens.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [page, q, status]);

  useEffect(() => {
    load();
  }, [load]);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setPage(1);
    setQ(searchInput.trim());
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Citizen records</h2>
          <p className="text-[var(--muted)] text-sm mt-1">
            {total} registered Fayda identities
          </p>
        </div>
        <Link
          to="/citizens/new"
          className="inline-flex items-center justify-center gap-2 bg-[var(--accent)] text-white font-semibold px-4 py-2.5 rounded-lg hover:bg-blue-600 transition"
        >
          <UserPlus className="w-4 h-4" />
          New citizen
        </Link>
      </div>

      <div className="bg-white rounded-xl border border-[var(--border)] p-4 flex flex-col sm:flex-row gap-3">
        <form onSubmit={handleSearch} className="flex-1 flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              className="w-full pl-10 pr-3 py-2 rounded-lg border border-[var(--border)] text-sm"
              placeholder="Search name, FYD-..., or FN-..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-[var(--brand)] text-white text-sm font-medium"
          >
            Search
          </button>
        </form>
        <select
          className="rounded-lg border border-[var(--border)] px-3 py-2 text-sm min-w-[140px]"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
          <option value="expired">Expired</option>
          <option value="revoked">Revoked</option>
        </select>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg px-4 py-3 text-sm">
          {error}
        </div>
      )}

      <div className="bg-white rounded-xl border border-[var(--border)] overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16 text-[var(--muted)] gap-2">
            <Loader2 className="w-5 h-5 animate-spin" />
            Loading records…
          </div>
        ) : citizens.length === 0 ? (
          <div className="text-center py-16 text-[var(--muted)]">
            No citizens found.{' '}
            <Link to="/citizens/new" className="text-[var(--accent)] font-medium">
              Add the first record
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-[var(--border)]">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold">Name</th>
                  <th className="text-left px-4 py-3 font-semibold">Fayda ID</th>
                  <th className="text-left px-4 py-3 font-semibold hidden md:table-cell">FN Number</th>
                  <th className="text-left px-4 py-3 font-semibold">Status</th>
                  <th className="text-right px-4 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {citizens.map((c) => (
                  <tr key={c._id} className="border-b border-[var(--border)] last:border-0 hover:bg-slate-50/80">
                    <td className="px-4 py-3 font-medium">{c.fullName}</td>
                    <td className="px-4 py-3 font-mono text-xs">{c.faydaId}</td>
                    <td className="px-4 py-3 font-mono text-xs hidden md:table-cell">{c.fnNumber}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={c.verificationStatus as VerificationStatus} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to={`/citizens/${c._id}`}
                        className="inline-flex items-center gap-1 text-[var(--accent)] font-semibold hover:underline"
                      >
                        <QrCode className="w-4 h-4" />
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {pages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[var(--border)] disabled:opacity-40"
          >
            <ChevronLeft className="w-4 h-4" /> Prev
          </button>
          <span className="text-sm text-[var(--muted)]">
            Page {page} of {pages}
          </span>
          <button
            type="button"
            disabled={page >= pages}
            onClick={() => setPage((p) => p + 1)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[var(--border)] disabled:opacity-40"
          >
            Next <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}

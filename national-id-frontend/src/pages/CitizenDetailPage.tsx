import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Download,
  Loader2,
  Pencil,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { citizensAPI } from '@/lib/api';
import CitizenForm, { toDateInput } from '@/components/CitizenForm';
import StatusBadge from '@/components/StatusBadge';
import type { Citizen, CitizenUpdateInput, QrData, VerificationStatus } from '@/types';

export default function CitizenDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [citizen, setCitizen] = useState<Citizen | null>(null);
  const [qr, setQr] = useState<QrData | null>(null);
  const [loading, setLoading] = useState(true);
  const [qrLoading, setQrLoading] = useState(false);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<CitizenUpdateInput>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadQr = useCallback(async (faydaId: string) => {
    setQrLoading(true);
    try {
      const data = await citizensAPI.getQr(faydaId);
      setQr(data);
    } catch {
      setQr(null);
    } finally {
      setQrLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await citizensAPI.getById(id);
        if (cancelled) return;
        setCitizen(data);
        setForm({
          fullName: data.fullName,
          dateOfBirth: toDateInput(data.dateOfBirth),
          gender: data.gender,
          nationality: data.nationality,
          phone: data.phone,
          email: data.email,
          photo: data.photo,
          verificationStatus: data.verificationStatus,
          issuedAt: toDateInput(data.issuedAt),
          expiresAt: toDateInput(data.expiresAt),
          address: data.address ?? {},
        });
        loadQr(data.faydaId);
      } catch (err: unknown) {
        if (!cancelled) {
          const msg =
            (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
            'Citizen not found.';
          setError(msg);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, loadQr]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    setError(null);
    try {
      const updated = await citizensAPI.update(id, form);
      setCitizen(updated);
      setEditing(false);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        'Update failed.';
      setError(msg);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!id || !citizen) return;
    if (!window.confirm(`Delete record for ${citizen.fullName}? This is a soft delete.`)) return;
    try {
      await citizensAPI.remove(id);
      navigate('/');
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        'Delete failed.';
      setError(msg);
    }
  }

  function downloadQr() {
    if (!qr?.qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qr.qrDataUrl;
    a.download = `${citizen?.faydaId ?? 'fayda'}.png`;
    a.click();
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-[var(--muted)] gap-2">
        <Loader2 className="w-6 h-6 animate-spin" />
        Loading…
      </div>
    );
  }

  if (!citizen) {
    return (
      <div className="text-center py-24">
        <p className="text-red-600 mb-4">{error ?? 'Not found'}</p>
        <Link to="/" className="text-[var(--accent)] font-medium">
          Back to list
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link to="/" className="inline-flex items-center gap-1 text-sm text-[var(--muted)] hover:text-[var(--text)]">
        <ArrowLeft className="w-4 h-4" /> Back to list
      </Link>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg px-4 py-3 text-sm">{error}</div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* QR panel */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl border border-[var(--border)] p-6 sticky top-6">
            <h3 className="font-bold text-lg mb-4">Fayda QR code</h3>
            <div className="flex flex-col items-center gap-4">
              {qrLoading ? (
                <Loader2 className="w-8 h-8 animate-spin text-[var(--muted)]" />
              ) : qr?.qrDataUrl ? (
                <img
                  src={qr.qrDataUrl}
                  alt={`QR for ${citizen.faydaId}`}
                  className="w-48 h-48 rounded-lg border border-[var(--border)] bg-white p-2"
                />
              ) : (
                <div className="w-48 h-48 rounded-lg bg-slate-100 flex items-center justify-center text-sm text-[var(--muted)]">
                  QR unavailable
                </div>
              )}
              <div className="text-center w-full">
                <p className="font-mono font-bold text-[var(--brand)]">{citizen.faydaId}</p>
                <p className="text-sm text-[var(--muted)] mt-1">{citizen.fullName}</p>
              </div>
              {qr?.payload && (
                <pre className="w-full text-[10px] bg-slate-50 border border-[var(--border)] rounded-lg p-2 overflow-x-auto text-left">
                  {qr.payload}
                </pre>
              )}
              <button
                type="button"
                onClick={downloadQr}
                disabled={!qr?.qrDataUrl}
                className="w-full inline-flex items-center justify-center gap-2 border border-[var(--border)] rounded-lg py-2 text-sm font-medium hover:bg-slate-50 disabled:opacity-40"
              >
                <Download className="w-4 h-4" />
                Download PNG
              </button>
            </div>
          </div>
        </div>

        {/* Detail / edit */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-xl border border-[var(--border)] p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
              <div>
                <h2 className="text-2xl font-bold">{citizen.fullName}</h2>
                <p className="font-mono text-sm text-[var(--muted)] mt-1">{citizen.fnNumber}</p>
              </div>
              <StatusBadge status={citizen.verificationStatus as VerificationStatus} />
            </div>

            {!editing ? (
              <>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 text-sm">
                  <div>
                    <dt className="text-[var(--muted)]">Date of birth</dt>
                    <dd className="font-medium">{toDateInput(citizen.dateOfBirth) || '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-[var(--muted)]">Gender</dt>
                    <dd className="font-medium capitalize">{citizen.gender}</dd>
                  </div>
                  <div>
                    <dt className="text-[var(--muted)]">Nationality</dt>
                    <dd className="font-medium">{citizen.nationality ?? '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-[var(--muted)]">Phone</dt>
                    <dd className="font-medium">{citizen.phone ?? '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-[var(--muted)]">Email</dt>
                    <dd className="font-medium">{citizen.email ?? '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-[var(--muted)]">Region</dt>
                    <dd className="font-medium">{citizen.address?.region ?? '—'}</dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-[var(--muted)]">Address</dt>
                    <dd className="font-medium">
                      {[
                        citizen.address?.specificAddress,
                        citizen.address?.kebele,
                        citizen.address?.woreda,
                        citizen.address?.zone,
                        citizen.address?.region,
                      ]
                        .filter(Boolean)
                        .join(', ') || '—'}
                    </dd>
                  </div>
                </dl>
                <div className="flex flex-wrap gap-3 mt-8 pt-6 border-t border-[var(--border)]">
                  <button
                    type="button"
                    onClick={() => setEditing(true)}
                    className="inline-flex items-center gap-2 bg-[var(--accent)] text-white font-semibold px-4 py-2 rounded-lg hover:bg-blue-600"
                  >
                    <Pencil className="w-4 h-4" />
                    Edit record
                  </button>
                  <button
                    type="button"
                    onClick={handleDelete}
                    className="inline-flex items-center gap-2 border border-red-200 text-red-700 font-semibold px-4 py-2 rounded-lg hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete
                  </button>
                </div>
              </>
            ) : (
              <form onSubmit={handleSave} className="space-y-6">
                <CitizenForm
                  mode="edit"
                  value={form}
                  onChange={setForm}
                  idFields={{ faydaId: citizen.faydaId, fnNumber: citizen.fnNumber }}
                />
                <div className="flex flex-wrap gap-3">
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 bg-[var(--accent)] text-white font-semibold px-4 py-2 rounded-lg hover:bg-blue-600 disabled:opacity-60"
                  >
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    Save changes
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="inline-flex items-center gap-2 border border-[var(--border)] px-4 py-2 rounded-lg hover:bg-slate-50"
                  >
                    <X className="w-4 h-4" />
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

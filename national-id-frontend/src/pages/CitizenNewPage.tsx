import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, Save } from 'lucide-react';
import { citizensAPI } from '@/lib/api';
import CitizenForm, { EMPTY_CITIZEN } from '@/components/CitizenForm';
import type { CitizenInput } from '@/types';

export default function CitizenNewPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState<CitizenInput>({ ...EMPTY_CITIZEN });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload: CitizenInput = {
        ...form,
        faydaId: form.faydaId.trim().toUpperCase(),
        fnNumber: form.fnNumber.trim().toUpperCase(),
        phone: form.phone?.trim() || undefined,
        email: form.email?.trim() || undefined,
        photo: form.photo?.trim() || undefined,
      };
      const created = await citizensAPI.create(payload);
      navigate(`/citizens/${created._id}`);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        'Failed to create citizen.';
      setError(msg);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Link to="/" className="inline-flex items-center gap-1 text-sm text-[var(--muted)] hover:text-[var(--text)]">
        <ArrowLeft className="w-4 h-4" /> Back to list
      </Link>
      <div>
        <h2 className="text-2xl font-bold">New citizen record</h2>
        <p className="text-sm text-[var(--muted)] mt-1">
          Fayda ID and FN number cannot be changed after creation.
        </p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg px-4 py-3 text-sm">{error}</div>
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-[var(--border)] p-6 space-y-6">
        <CitizenForm
          mode="create"
          value={form}
          onChange={(next) => setForm(next as CitizenInput)}
        />
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 bg-[var(--accent)] text-white font-semibold px-5 py-2.5 rounded-lg hover:bg-blue-600 disabled:opacity-60"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Create record
        </button>
      </form>
    </div>
  );
}

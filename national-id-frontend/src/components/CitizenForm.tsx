import type { CitizenInput, CitizenUpdateInput, Gender, VerificationStatus } from '@/types';

export function toDateInput(iso?: string) {
  if (!iso) return '';
  return iso.split('T')[0] ?? '';
}

export const EMPTY_CITIZEN: CitizenInput = {
  faydaId: '',
  fnNumber: '',
  fullName: '',
  dateOfBirth: '',
  gender: 'male',
  nationality: 'Ethiopian',
  phone: '',
  email: '',
  photo: '',
  verificationStatus: 'active',
  address: { region: '', zone: '', woreda: '', kebele: '', specificAddress: '' },
};

interface Props {
  mode: 'create' | 'edit';
  value: CitizenInput | CitizenUpdateInput;
  onChange: (next: CitizenInput | CitizenUpdateInput) => void;
  idFields?: { faydaId: string; fnNumber: string };
}

const inputClass =
  'w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/30 focus:border-[var(--accent)]';
const labelClass = 'block text-sm font-medium text-slate-700 mb-1';

export default function CitizenForm({ mode, value, onChange, idFields }: Props) {
  const v = value as CitizenInput;
  const addr = v.address ?? {};

  function patch(partial: Partial<CitizenInput>) {
    onChange({ ...value, ...partial });
  }

  function patchAddress(partial: Partial<NonNullable<CitizenInput['address']>>) {
    onChange({ ...value, address: { ...addr, ...partial } });
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {mode === 'create' ? (
        <>
          <div>
            <label className={labelClass}>Fayda ID *</label>
            <input
              className={inputClass}
              placeholder="FYD-1001-AA01"
              value={v.faydaId}
              onChange={(e) => patch({ faydaId: e.target.value.toUpperCase() })}
            />
          </div>
          <div>
            <label className={labelClass}>FN Number *</label>
            <input
              className={inputClass}
              placeholder="FN-1001AA0100"
              value={v.fnNumber}
              onChange={(e) => patch({ fnNumber: e.target.value.toUpperCase() })}
            />
          </div>
        </>
      ) : idFields ? (
        <>
          <div>
            <label className={labelClass}>Fayda ID</label>
            <input className={`${inputClass} bg-slate-50 text-slate-500`} value={idFields.faydaId} readOnly />
          </div>
          <div>
            <label className={labelClass}>FN Number</label>
            <input className={`${inputClass} bg-slate-50 text-slate-500`} value={idFields.fnNumber} readOnly />
          </div>
        </>
      ) : null}

      <div className="md:col-span-2">
        <label className={labelClass}>Full name *</label>
        <input
          className={inputClass}
          value={v.fullName ?? ''}
          onChange={(e) => patch({ fullName: e.target.value })}
        />
      </div>

      <div>
        <label className={labelClass}>Date of birth *</label>
        <input
          type="date"
          className={inputClass}
          value={toDateInput(v.dateOfBirth)}
          onChange={(e) => patch({ dateOfBirth: e.target.value })}
        />
      </div>

      <div>
        <label className={labelClass}>Gender *</label>
        <select
          className={inputClass}
          value={v.gender ?? 'male'}
          onChange={(e) => patch({ gender: e.target.value as Gender })}
        >
          <option value="male">Male</option>
          <option value="female">Female</option>
          <option value="other">Other</option>
        </select>
      </div>

      <div>
        <label className={labelClass}>Nationality</label>
        <input
          className={inputClass}
          value={v.nationality ?? ''}
          onChange={(e) => patch({ nationality: e.target.value })}
        />
      </div>

      <div>
        <label className={labelClass}>Status</label>
        <select
          className={inputClass}
          value={v.verificationStatus ?? 'active'}
          onChange={(e) => patch({ verificationStatus: e.target.value as VerificationStatus })}
        >
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
          <option value="expired">Expired</option>
          <option value="revoked">Revoked</option>
        </select>
      </div>

      <div>
        <label className={labelClass}>Phone</label>
        <input
          className={inputClass}
          value={v.phone ?? ''}
          onChange={(e) => patch({ phone: e.target.value })}
        />
      </div>

      <div>
        <label className={labelClass}>Email</label>
        <input
          type="email"
          className={inputClass}
          value={v.email ?? ''}
          onChange={(e) => patch({ email: e.target.value })}
        />
      </div>

      <div className="md:col-span-2">
        <label className={labelClass}>Photo URL</label>
        <input
          className={inputClass}
          placeholder="https://..."
          value={v.photo ?? ''}
          onChange={(e) => patch({ photo: e.target.value })}
        />
      </div>

      <div>
        <label className={labelClass}>Region</label>
        <input
          className={inputClass}
          value={addr.region ?? ''}
          onChange={(e) => patchAddress({ region: e.target.value })}
        />
      </div>
      <div>
        <label className={labelClass}>Zone</label>
        <input
          className={inputClass}
          value={addr.zone ?? ''}
          onChange={(e) => patchAddress({ zone: e.target.value })}
        />
      </div>
      <div>
        <label className={labelClass}>Woreda</label>
        <input
          className={inputClass}
          value={addr.woreda ?? ''}
          onChange={(e) => patchAddress({ woreda: e.target.value })}
        />
      </div>
      <div>
        <label className={labelClass}>Kebele</label>
        <input
          className={inputClass}
          value={addr.kebele ?? ''}
          onChange={(e) => patchAddress({ kebele: e.target.value })}
        />
      </div>
      <div className="md:col-span-2">
        <label className={labelClass}>Street / specific address</label>
        <input
          className={inputClass}
          value={addr.specificAddress ?? ''}
          onChange={(e) => patchAddress({ specificAddress: e.target.value })}
        />
      </div>

      <div>
        <label className={labelClass}>Issued at</label>
        <input
          type="date"
          className={inputClass}
          value={toDateInput(v.issuedAt)}
          onChange={(e) => patch({ issuedAt: e.target.value || undefined })}
        />
      </div>
      <div>
        <label className={labelClass}>Expires at</label>
        <input
          type="date"
          className={inputClass}
          value={toDateInput(v.expiresAt)}
          onChange={(e) => patch({ expiresAt: e.target.value || undefined })}
        />
      </div>
    </div>
  );
}

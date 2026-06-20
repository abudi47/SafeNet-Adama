import type { VerificationStatus } from '@/types';

const STYLES: Record<VerificationStatus, string> = {
  active: 'bg-green-100 text-green-800 border-green-200',
  suspended: 'bg-red-100 text-red-800 border-red-200',
  expired: 'bg-amber-100 text-amber-900 border-amber-200',
  revoked: 'bg-slate-200 text-slate-800 border-slate-300',
};

export default function StatusBadge({ status }: { status: VerificationStatus }) {
  return (
    <span
      className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${STYLES[status]}`}
    >
      {status}
    </span>
  );
}

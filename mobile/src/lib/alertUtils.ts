import type { Alert } from '../types';

export function officerIdFromAck(entry: {
  officerId?: string | { _id?: string };
}): string | undefined {
  const id = entry.officerId;
  if (!id) return undefined;
  if (typeof id === 'string') return id;
  return id._id;
}

export function isAcknowledgedByUser(alert: Alert, userId?: string): boolean {
  if (!userId) return false;
  return (alert.acknowledgedBy ?? []).some(
    (a) => officerIdFromAck(a) === userId,
  );
}

/** Pull "Location: …" line from CSO broadcast message. */
export function extractLocationLine(message?: string): string | undefined {
  if (!message) return undefined;
  const match = message.match(/Location:\s*(.+?)(?:\n\n|$)/i);
  return match?.[1]?.trim();
}

export function formatAlertCoords(location?: Alert['location']): string | undefined {
  const coords = location?.coordinates;
  if (!coords || coords.length < 2) return undefined;
  const [lng, lat] = coords;
  return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
}

export function formatRelativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString('en-ET', { month: 'short', day: 'numeric' });
}

const PRIORITY_ORDER: Record<string, number> = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
};

export function sortAlertsForOfficer(alerts: Alert[], userId?: string): Alert[] {
  return [...alerts].sort((a, b) => {
    const aActive = a.status === 'active' ? 1 : 0;
    const bActive = b.status === 'active' ? 1 : 0;
    if (bActive !== aActive) return bActive - aActive;

    const aNeed = a.status === 'active' && !isAcknowledgedByUser(a, userId) ? 1 : 0;
    const bNeed = b.status === 'active' && !isAcknowledgedByUser(b, userId) ? 1 : 0;
    if (bNeed !== aNeed) return bNeed - aNeed;

    const pDiff =
      (PRIORITY_ORDER[b.priority] ?? 0) - (PRIORITY_ORDER[a.priority] ?? 0);
    if (pDiff !== 0) return pDiff;

    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

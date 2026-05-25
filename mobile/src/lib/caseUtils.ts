import { Colors } from '../constants/colors';
import type { CaseLocation } from '../types';

export const CASE_STATUS_COLORS: Record<string, string> = {
  pending: Colors.info,
  registered: Colors.accent,
  assigned: Colors.primaryLight,
  investigating: Colors.warning,
  under_review: Colors.warning,
  pending_closure: Colors.textSecondary,
  closed: Colors.success,
  rejected: Colors.danger,
};

export const CASE_STATUS_LABELS: Record<string, string> = {
  pending: 'Pending',
  registered: 'Registered',
  assigned: 'Assigned',
  investigating: 'Investigating',
  under_review: 'Under Review',
  pending_closure: 'Pending Closure',
  closed: 'Closed',
  rejected: 'Rejected',
};

export const PRIORITY_COLORS: Record<string, string> = {
  low: Colors.textLight,
  medium: Colors.accent,
  high: Colors.warning,
  critical: Colors.danger,
};

export function formatCaseStatus(status: string): string {
  return CASE_STATUS_LABELS[status] ?? status.replace(/_/g, ' ');
}

export function formatCrimeType(crimeType: string): string {
  return crimeType.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Status transitions allowed per role (matches backend cases.controller updateStatus). */
export const ROLE_STATUS_TRANSITIONS: Record<
  string,
  Record<string, string[]> | null
> = {
  officer: {
    assigned: ['investigating'],
    investigating: ['under_review'],
  },
  investigator: {
    assigned: ['investigating'],
    investigating: ['under_review'],
  },
  commander: {
    under_review: ['pending_closure', 'investigating'],
    pending_closure: ['closed'],
  },
  cso: {
    pending: ['registered', 'rejected'],
  },
  admin: null,
};

const ALL_STATUS_TRANSITIONS: Record<string, string[]> = {
  pending: ['registered', 'rejected'],
  registered: ['assigned'],
  assigned: ['investigating'],
  investigating: ['under_review'],
  under_review: ['pending_closure', 'investigating'],
  pending_closure: ['closed'],
  closed: [],
  rejected: [],
};

export function getAllowedStatusTransitions(
  role: string,
  currentStatus: string,
): string[] {
  const rules = ROLE_STATUS_TRANSITIONS[role];
  if (rules === null) {
    return ALL_STATUS_TRANSITIONS[currentStatus] ?? [];
  }
  if (!rules) return [];
  return rules[currentStatus] ?? [];
}

export const RELATIONSHIP_TYPES = [
  'suspect',
  'witness',
  'victim',
  'complainant',
  'relative',
  'informant',
  'associate',
  'other',
] as const;

export const SUSPECT_PRIORITIES = ['low', 'medium', 'high', 'main', 'final'] as const;

export const SUSPECT_PRIORITY_LABELS: Record<string, string> = {
  low: 'Low Priority',
  medium: 'Medium Priority',
  high: 'High Priority',
  main: 'Main Suspect',
  final: 'Final Suspect',
};

export const SUSPECT_STATUSES = [
  'under_investigation',
  'cleared',
  'wanted',
  'confirmed_criminal_candidate',
] as const;

export const SUSPECT_STATUS_LABELS: Record<string, string> = {
  under_investigation: 'Under Investigation',
  cleared: 'Cleared',
  wanted: 'Wanted',
  confirmed_criminal_candidate: 'Confirmed Criminal Candidate',
};

export const SUSPECT_PRIORITY_COLORS: Record<string, string> = {
  low: Colors.textSecondary,
  medium: Colors.warning,
  high: Colors.danger,
  main: Colors.danger,
  final: Colors.dangerDark,
};

export function formatCaseLocation(
  location?: CaseLocation | string | null,
): string | null {
  if (!location) return null;
  if (typeof location === 'string') return location;
  if (location.address) return location.address;
  const coords = location.coordinates?.coordinates;
  if (coords && coords.length >= 2) {
    return `${coords[1].toFixed(5)}, ${coords[0].toFixed(5)}`;
  }
  return null;
}

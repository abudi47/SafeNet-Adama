import { describe, it, expect } from 'vitest';
import {
  isAcknowledgedByUser,
  extractLocationLine,
  formatAlertCoords,
  sortAlertsForOfficer,
} from './alertUtils';
import type { Alert } from '../types';

function makeAlert(overrides: Partial<Alert> = {}): Alert {
  return {
    _id: '1',
    type: 'crime',
    priority: 'medium',
    title: 'Test',
    message: 'msg',
    status: 'active',
    createdBy: 'cso-1',
    recipientIds: [],
    acknowledgedBy: [],
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

describe('isAcknowledgedByUser', () => {
  it('returns false when userId is missing', () => {
    const alert = makeAlert({
      acknowledgedBy: [{ officerId: 'u1', acknowledgedAt: new Date().toISOString() }],
    });
    expect(isAcknowledgedByUser(alert, undefined)).toBe(false);
  });

  it('matches populated officerId object', () => {
    const alert = makeAlert({
      acknowledgedBy: [
        { officerId: { _id: 'off-99' } as { _id: string }, acknowledgedAt: new Date().toISOString() },
      ],
    });
    expect(isAcknowledgedByUser(alert, 'off-99')).toBe(true);
  });
});

describe('extractLocationLine', () => {
  it('parses Location line from CSO message', () => {
    const msg = 'Active incident.\n\nLocation: Bole Road, near stadium\n\nRespond immediately.';
    expect(extractLocationLine(msg)).toBe('Bole Road, near stadium');
  });

  it('returns undefined when no location line', () => {
    expect(extractLocationLine('No address here')).toBeUndefined();
  });
});

describe('formatAlertCoords', () => {
  it('formats GeoJSON coordinates as lat,lng', () => {
    expect(
      formatAlertCoords({ type: 'Point', coordinates: [39.27, 8.55] }),
    ).toBe('8.5500, 39.2700');
  });
});

describe('sortAlertsForOfficer', () => {
  it('prioritizes unacknowledged active alerts', () => {
    const userId = 'off-1';
    const alerts = [
      makeAlert({
        _id: 'a',
        status: 'active',
        priority: 'low',
        acknowledgedBy: [{ officerId: userId, acknowledgedAt: new Date().toISOString() }],
        createdAt: '2026-05-20T10:00:00Z',
      }),
      makeAlert({
        _id: 'b',
        status: 'active',
        priority: 'medium',
        acknowledgedBy: [],
        createdAt: '2026-05-19T10:00:00Z',
      }),
    ];

    const sorted = sortAlertsForOfficer(alerts, userId);
    expect(sorted[0]._id).toBe('b');
  });
});

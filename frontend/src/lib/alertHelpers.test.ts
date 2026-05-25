import { describe, it, expect } from 'vitest'
import { normalizeAlert, normalizeAlerts } from './alertHelpers'
import type { Alert } from '@/types'

describe('normalizeAlert', () => {
  it('fills defaults when socket payload omits optional fields', () => {
    const raw = {
      _id: 'alert-1',
      title: 'Robbery in progress',
      message: 'Location: Bole\n\nAll units',
    }

    const alert = normalizeAlert(raw)

    expect(alert._id).toBe('alert-1')
    expect(alert.type).toBe('crime')
    expect(alert.priority).toBe('medium')
    expect(alert.status).toBe('active')
    expect(alert.acknowledgedBy).toEqual([])
    expect(alert.recipientIds).toEqual([])
  })

  it('preserves acknowledgedBy array when present', () => {
    const raw = {
      _id: 'alert-2',
      acknowledgedBy: [{ officerId: 'off-1', acknowledgedAt: '2026-01-01T00:00:00Z' }],
    } as Partial<Alert> & { _id: string }

    expect(normalizeAlert(raw).acknowledgedBy).toHaveLength(1)
  })

  it('coerces non-array acknowledgedBy to empty array (regression)', () => {
    const raw = {
      _id: 'alert-3',
      acknowledgedBy: undefined,
    } as Partial<Alert> & { _id: string }

    expect(normalizeAlert(raw).acknowledgedBy).toEqual([])
  })
})

describe('normalizeAlerts', () => {
  it('returns empty array for non-array input', () => {
    expect(normalizeAlerts(null as unknown as unknown[])).toEqual([])
    expect(normalizeAlerts(undefined as unknown as unknown[])).toEqual([])
  })

  it('filters invalid entries and normalizes valid ones', () => {
    const items = [
      { _id: 'a1', title: 'One' },
      null,
      { noId: true },
      { _id: 'a2', title: 'Two', acknowledgedBy: [] },
    ]

    const result = normalizeAlerts(items)
    expect(result).toHaveLength(2)
    expect(result[0]._id).toBe('a1')
    expect(result[1]._id).toBe('a2')
  })
})

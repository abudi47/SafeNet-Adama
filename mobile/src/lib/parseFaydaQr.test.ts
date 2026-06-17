import { describe, expect, it } from 'vitest';
import { parseFaydaQrPayload } from './parseFaydaQr';

describe('parseFaydaQrPayload', () => {
  it('parses JSON payloads from the National ID Service', () => {
    const payload = JSON.stringify({ v: 1, type: 'fayda', faydaId: 'FYD-1001-AA01' });
    expect(parseFaydaQrPayload(payload)).toBe('FYD-1001-AA01');
  });

  it('parses plain Fayda ID strings', () => {
    expect(parseFaydaQrPayload('fyd-1002-bb02')).toBe('FYD-1002-BB02');
  });

  it('parses FN numbers from JSON or plain text', () => {
    expect(parseFaydaQrPayload(JSON.stringify({ fnNumber: 'FN-1001AA0100' }))).toBe('FN-1001AA0100');
    expect(parseFaydaQrPayload('fn-1001aa0100')).toBe('FN-1001AA0100');
  });

  it('returns null for invalid QR data', () => {
    expect(parseFaydaQrPayload('not-a-valid-id')).toBeNull();
    expect(parseFaydaQrPayload('')).toBeNull();
  });
});

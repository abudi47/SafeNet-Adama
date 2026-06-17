const { buildFaydaQrPayload, parseFaydaQrPayload } = require('../../src/utils/faydaQr');

describe('faydaQr utils', () => {
  it('builds and parses a round-trip Fayda QR payload', () => {
    const payload = buildFaydaQrPayload('FYD-1001-AA01');
    expect(JSON.parse(payload)).toEqual({
      v: 1,
      type: 'fayda',
      faydaId: 'FYD-1001-AA01',
    });
    expect(parseFaydaQrPayload(payload)).toBe('FYD-1001-AA01');
  });

  it('parses plain Fayda IDs and FN numbers', () => {
    expect(parseFaydaQrPayload('FYD-5555-TT01')).toBe('FYD-5555-TT01');
    expect(parseFaydaQrPayload('FN-1001AA0100')).toBe('FN-1001AA0100');
  });

  it('returns null for unrelated QR content', () => {
    expect(parseFaydaQrPayload('https://example.com')).toBeNull();
  });
});

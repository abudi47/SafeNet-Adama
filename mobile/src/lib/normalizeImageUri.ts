export function normalizeImageUri(uri?: string | null): string | undefined {
  if (!uri) return undefined;
  const value = uri.trim();
  if (!value) return undefined;

  // Already a valid URI scheme for RN Image
  if (
    value.startsWith('http://') ||
    value.startsWith('https://') ||
    value.startsWith('file://') ||
    value.startsWith('content://') ||
    value.startsWith('data:image/')
  ) {
    return value;
  }

  // Heuristic: raw base64 with no prefix
  // - PNG often starts with iVBORw0KGgo
  // - JPEG often starts with /9j/
  const looksBase64 = /^[A-Za-z0-9+/=\r\n]+$/.test(value) && value.length > 128;
  if (!looksBase64) return undefined;

  if (value.startsWith('iVBORw0KGgo')) return `data:image/png;base64,${value}`;
  if (value.startsWith('/9j/')) return `data:image/jpeg;base64,${value}`;
  return `data:image/jpeg;base64,${value}`;
}


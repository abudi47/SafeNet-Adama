const QRCode = require('qrcode');

const FAYDA_ID_REGEX = /^FYD-[A-Z0-9]{4}-[A-Z0-9]{4}$/i;
const FN_NUMBER_REGEX = /^FN-[A-Z0-9]{10}$/i;

/**
 * Build the canonical QR payload for a Fayda national ID card.
 * Mobile scanners and verification flows should parse this JSON structure.
 */
function buildFaydaQrPayload(faydaId) {
  return JSON.stringify({
    v: 1,
    type: 'fayda',
    faydaId: faydaId.toUpperCase().trim(),
  });
}

/**
 * Extract a Fayda ID or FN number from raw QR scan data.
 * Accepts JSON payloads from this service or plain ID strings.
 */
function parseFaydaQrPayload(raw) {
  if (!raw || typeof raw !== 'string') return null;

  const trimmed = raw.trim();

  try {
    const parsed = JSON.parse(trimmed);
    if (parsed.faydaId && FAYDA_ID_REGEX.test(parsed.faydaId)) {
      return parsed.faydaId.toUpperCase();
    }
    if (parsed.fnNumber && FN_NUMBER_REGEX.test(parsed.fnNumber)) {
      return parsed.fnNumber.toUpperCase();
    }
  } catch {
    // Not JSON — fall through to plain-text parsing.
  }

  if (FAYDA_ID_REGEX.test(trimmed)) return trimmed.toUpperCase();
  if (FN_NUMBER_REGEX.test(trimmed)) return trimmed.toUpperCase();

  return null;
}

async function generateQrPngBuffer(faydaId, options = {}) {
  const payload = buildFaydaQrPayload(faydaId);
  return QRCode.toBuffer(payload, {
    type: 'png',
    margin: 2,
    width: options.width ?? 300,
    errorCorrectionLevel: 'M',
  });
}

async function generateQrDataUrl(faydaId, options = {}) {
  const payload = buildFaydaQrPayload(faydaId);
  return QRCode.toDataURL(payload, {
    margin: 2,
    width: options.width ?? 300,
    errorCorrectionLevel: 'M',
  });
}

module.exports = {
  FAYDA_ID_REGEX,
  FN_NUMBER_REGEX,
  buildFaydaQrPayload,
  parseFaydaQrPayload,
  generateQrPngBuffer,
  generateQrDataUrl,
};

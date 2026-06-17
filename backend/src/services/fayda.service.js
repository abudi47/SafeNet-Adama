/**
 * Fayda National ID Verification Service — HTTP Client
 *
 * Replaces the previous in-memory mock with real API calls to the
 * standalone National ID Service (national-id-service/).
 *
 * Configuration (backend/.env):
 *   NATIONAL_ID_SERVICE_URL  — Base URL of the National ID Service, e.g. http://127.0.0.1:6010
 *   NATIONAL_ID_SERVICE_KEY  — API key sent in the X-API-Key header
 *
 * The public interface (verifyNationalId, searchCitizens) is preserved so the
 * existing fayda.controller.js and any other callers require no changes.
 */

const NATIONAL_ID_URL = (process.env.NATIONAL_ID_SERVICE_URL || 'http://127.0.0.1:6010').replace(/\/$/, '');
const NATIONAL_ID_KEY = process.env.NATIONAL_ID_SERVICE_KEY || '';

if (!process.env.NATIONAL_ID_SERVICE_URL) {
  console.warn(
    '⚠️  NATIONAL_ID_SERVICE_URL is not set. Using default http://127.0.0.1:6010. ' +
    'Set this in backend/.env for production.'
  );
}
if (!NATIONAL_ID_KEY) {
  console.warn('⚠️  NATIONAL_ID_SERVICE_KEY is not set. Requests to National ID Service will be rejected (401).');
}

// ---------------------------------------------------------------------------
// Internal HTTP helper
// ---------------------------------------------------------------------------

/**
 * Perform an authenticated request to the National ID Service.
 *
 * Uses the native `fetch` API (Node 18+). Throws on network errors or
 * non-2xx/404 responses. Returns the parsed JSON body for all others.
 *
 * @param {string} path    e.g. '/api/citizens/fayda/FYD-1001-AA01'
 * @param {RequestInit} [options]
 * @returns {Promise<{ok: boolean, status: number, body: object}>}
 */
async function request(path, options = {}) {
  const url = `${NATIONAL_ID_URL}${path}`;

  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'X-API-Key': NATIONAL_ID_KEY,
      ...(options.headers || {}),
    },
  });

  let body;
  try {
    body = await res.json();
  } catch {
    body = { success: false, message: `Non-JSON response from National ID Service (HTTP ${res.status})` };
  }

  return { ok: res.ok, status: res.status, body };
}

// ---------------------------------------------------------------------------
// Public API — matches the interface previously exported by the mock
// ---------------------------------------------------------------------------

/**
 * Verify a Fayda national ID against the National ID Service.
 *
 * @param {string} nationalId  e.g. "FYD-1001-AA01"
 * @returns {Promise<{verified: boolean, citizen: object|null, idStatus: string, message: string}>}
 */
async function verifyNationalId(nationalId) {
  const id = nationalId.trim().toUpperCase();
  const verifyBody = id.startsWith('FN-') ? { fnNumber: id } : { faydaId: id };

  let res;
  try {
    res = await request('/api/verify', {
      method: 'POST',
      body: JSON.stringify(verifyBody),
    });
  } catch (err) {
    console.error('[fayda.service] National ID Service unreachable:', err.message);
    return {
      verified: false,
      citizen: null,
      idStatus: 'service_unavailable',
      message: 'Identity verification service is temporarily unavailable. Please try again later.',
    };
  }

  if (!res.ok && res.status !== 200) {
    console.error('[fayda.service] Unexpected status from National ID Service:', res.status, res.body);
    return {
      verified: false,
      citizen: null,
      idStatus: 'service_error',
      message: 'An error occurred while verifying the national ID.',
    };
  }

  // The National ID Service wraps its response in data: { verified, idStatus, citizen, message }
  const payload = res.body?.data || res.body;
  return {
    verified: payload.verified ?? false,
    citizen: payload.citizen ?? null,
    idStatus: payload.idStatus ?? 'unknown',
    message: payload.message ?? '',
  };
}

/**
 * Search citizens by name or partial ID.
 *
 * @param {string} query  Partial name or ID prefix
 * @returns {Promise<object[]>}
 */
async function searchCitizens(query) {
  let res;
  try {
    res = await request(`/api/citizens/search?q=${encodeURIComponent(query)}`);
  } catch (err) {
    console.error('[fayda.service] National ID Service unreachable:', err.message);
    const e = new Error('National ID Service is currently unreachable. Please try again later.');
    e.statusCode = 503;
    e.code = 'NID_SERVICE_UNAVAILABLE';
    throw e;
  }

  if (!res.ok) {
    console.error('[fayda.service] Search failed:', res.status, res.body?.message);
    const e = new Error(res.body?.message || 'National ID search failed.');
    e.statusCode = res.status;
    throw e;
  }

  return res.body?.data ?? [];
}

/**
 * Fetch a citizen's full record by Fayda ID.
 * Useful for callers that need the complete record, not just verification status.
 *
 * @param {string} faydaId
 * @returns {Promise<object|null>}
 */
async function getCitizenByFaydaId(faydaId) {
  let res;
  try {
    res = await request(`/api/citizens/fayda/${encodeURIComponent(faydaId.toUpperCase())}`);
  } catch (err) {
    console.error('[fayda.service] National ID Service unreachable:', err.message);
    return null;
  }

  if (res.status === 404) return null;
  if (!res.ok) {
    console.error('[fayda.service] getCitizenByFaydaId failed:', res.status, res.body?.message);
    return null;
  }

  return res.body?.data ?? null;
}

/**
 * Fetch a citizen's full record by FN Number.
 *
 * @param {string} fnNumber
 * @returns {Promise<object|null>}
 */
async function getCitizenByFnNumber(fnNumber) {
  let res;
  try {
    res = await request(`/api/citizens/fn/${encodeURIComponent(fnNumber.toUpperCase())}`);
  } catch (err) {
    console.error('[fayda.service] National ID Service unreachable:', err.message);
    return null;
  }

  if (res.status === 404) return null;
  if (!res.ok) {
    console.error('[fayda.service] getCitizenByFnNumber failed:', res.status, res.body?.message);
    return null;
  }

  return res.body?.data ?? null;
}

module.exports = {
  verifyNationalId,
  searchCitizens,
  getCitizenByFaydaId,
  getCitizenByFnNumber,
};
